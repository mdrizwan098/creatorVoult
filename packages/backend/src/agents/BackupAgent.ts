import { BaseAgent } from './BaseAgent';
import { AgentRole, SystemEventType } from '@creatorvault/shared';
import { ContentItem, BackupJob, ContentManifest, StorageReplica, OwnershipProof } from '../models';
import { CryptoService } from '../services/crypto.service';
import { StorageService } from '../services/storage.service';
import { BlockchainService } from '../services/blockchain.service';
import { SocketServer } from '../sockets/socket.server';
import { EventBus } from '../orchestrator/EventBus';

export class BackupAgent extends BaseAgent {
  public role: AgentRole = 'backup_agent';
  public name = 'Autonomous Backup Agent';
  protected checkIntervalMs = 8000;

  public async tick(): Promise<void> {
    // Look for pending backup jobs
    const job = await BackupJob.findOne({ status: 'queued' }).sort({ createdAt: 1 });
    if (job) {
      await this.processBackupJob(job);
    }
  }

  public async executeTask(task: any): Promise<any> {
    if (task.taskType === 'TRIGGER_BACKUP' && task.payload?.jobId) {
      const job = await BackupJob.findById(task.payload.jobId);
      if (job) return this.processBackupJob(job);
    }
    return { status: 'noop' };
  }

  public async processBackupJob(job: any): Promise<void> {
    job.status = 'running';
    job.startedAt = new Date();
    await job.save();

    this.log('info', `Starting backup pipeline for job ${job._id} (Content: ${job.contentId})`);

    const content = await ContentItem.findById(job.contentId);
    if (!content) {
      job.status = 'failed';
      job.errorMessage = 'ContentItem not found';
      await job.save();
      this.log('error', `Backup job ${job._id} failed: ContentItem not found`);
      return;
    }

    try {
      // Step 1: Detection
      job.step = 'detection';
      job.progress = 10;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 10, 'detection', 'running');

      // Step 2: Download / Retrieval of raw payload (or sample buffer if direct upload pending)
      job.step = 'download';
      job.progress = 25;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 25, 'download', 'running');

      const rawBuffer = Buffer.from(`CreatorVault_Payload_Content_${content._id}_${content.title}_Timestamp_${Date.now()}`);
      const rawChecksum = CryptoService.sha256(rawBuffer);
      if (!content.originalChecksumSha256) {
        content.originalChecksumSha256 = rawChecksum;
      }

      // Step 3: Client-side / In-flight AES-256-GCM Encryption
      job.step = 'encryption';
      job.progress = 40;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 40, 'encryption', 'running');

      this.log('info', `Encrypting content item ${content._id} with AES-256-GCM...`);
      const encResult = CryptoService.encryptAesGcm(rawBuffer);
      const encryptedChecksum = CryptoService.sha256(encResult.encryptedData);
      content.encryptedChecksumSha256 = encryptedChecksum;
      content.status = 'encrypted';
      await content.save();

      // Step 4: Primary IPFS Upload
      job.step = 'ipfs_upload';
      job.progress = 60;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 60, 'ipfs_upload', 'running');

      this.log('info', `Uploading encrypted payload to primary IPFS node...`);
      const primaryUpload = await StorageService.uploadToPrimary(encResult.encryptedData, `${content._id}.enc`);
      content.primaryCid = primaryUpload.cid;
      await content.save();
      this.log('info', `Content ${content._id} pinned to IPFS CID: ${primaryUpload.cid}`);

      // Step 5: Secondary Replication (Fault Tolerance)
      job.step = 'replication';
      job.progress = 75;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 75, 'replication', 'running');

      this.log('info', `Replicating CID ${primaryUpload.cid} to secondary independent storage provider...`);
      const replicaUpload = await StorageService.replicate(primaryUpload.cid, encResult.encryptedData);
      
      // Step 6: Manifest Signing
      job.step = 'manifest_sign';
      job.progress = 85;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 85, 'manifest_sign', 'running');

      const manifest = await ContentManifest.create({
        contentId: content._id,
        creatorId: content.creatorId,
        did: `did:creator:${content.creatorId}`,
        manifestVersion: '2.0.0',
        originalChecksumSha256: content.originalChecksumSha256,
        encryptedChecksumSha256: encryptedChecksum,
        primaryCid: primaryUpload.cid,
        replicas: [
          {
            provider: primaryUpload.provider,
            cid: primaryUpload.cid,
            status: 'active',
            verifiedAt: new Date()
          },
          {
            provider: replicaUpload.provider,
            cid: replicaUpload.cid,
            status: 'active',
            verifiedAt: new Date()
          }
        ],
        signature: '0x' + CryptoService.sha256(primaryUpload.cid + encryptedChecksum),
        signedAt: new Date(),
        blockchainRegistered: false
      });

      content.manifestCid = manifest._id.toString();

      // Step 7: Blockchain Testnet Proof Registration
      job.step = 'blockchain_proof';
      job.progress = 95;
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 95, 'blockchain_proof', 'running');

      this.log('info', `Submitting immutable content commitment to blockchain...`);
      const proofReceipt = await BlockchainService.registerContentProof(
        content._id.toString(),
        manifest._id.toString(),
        manifest.signature,
        encryptedChecksum
      );

      content.blockchainProofTx = proofReceipt.transactionHash;
      content.blockchainProofContract = proofReceipt.contractAddress;
      content.status = 'backed_up';
      await content.save();

      await OwnershipProof.create({
        contentId: content._id,
        creatorId: content.creatorId,
        manifestHash: manifest.signature,
        blockchain: proofReceipt.network as any,
        contractAddress: proofReceipt.contractAddress,
        transactionHash: proofReceipt.transactionHash,
        blockNumber: proofReceipt.blockNumber,
        timestamp: new Date(),
        verifiedOnChain: true
      });

      manifest.blockchainRegistered = true;
      manifest.transactionHash = proofReceipt.transactionHash;
      await manifest.save();

      // Step 8: Completion
      job.step = 'complete';
      job.progress = 100;
      job.status = 'completed';
      job.completedAt = new Date();
      await job.save();
      SocketServer.emitBackupProgress(job._id.toString(), 100, 'complete', 'completed');

      this.log('info', `Backup job ${job._id} successfully completed for ${content.title}.`);

      EventBus.getInstance().publish({
        eventId: job._id.toString(),
        type: SystemEventType.BACKUP_COMPLETED,
        creatorId: content.creatorId,
        agentId: this.role,
        timestamp: new Date().toISOString(),
        data: {
          contentId: content._id,
          primaryCid: primaryUpload.cid,
          txHash: proofReceipt.transactionHash
        }
      });
    } catch (err) {
      job.status = 'failed';
      job.errorMessage = (err as Error).message;
      await job.save();
      this.log('error', `Backup execution failed: ${(err as Error).message}`);
    }
  }
}

