import { BaseAgent } from './BaseAgent';
import { AgentRole, SystemEventType } from '@creatorvault/shared';
import { ContentManifest, StorageProvider } from '../models';
import { StorageService } from '../services/storage.service';
import { EventBus } from '../orchestrator/EventBus';

export class StorageAgent extends BaseAgent {
  public role: AgentRole = 'storage_agent';
  public name = 'Decentralized Storage & Replication Agent';
  protected checkIntervalMs = 15000;

  public async tick(): Promise<void> {
    // 1. Check provider availability
    const providers = await StorageService.getProvidersStatus();
    for (const p of providers) {
      if (!p.available && p.id !== 'ipfs_pinata') {
        this.log('warning', `Storage provider ${p.name} (${p.id}) detected offline!`);
        EventBus.getInstance().publish({
          eventId: `prov_fail_${p.id}_${Date.now()}`,
          type: SystemEventType.STORAGE_PROVIDER_FAILED,
          agentId: this.role,
          timestamp: new Date().toISOString(),
          data: { providerId: p.id, providerName: p.name }
        });
      }
    }

    // 2. Scan manifests to ensure each has at least 2 active replicas
    const manifests = await ContentManifest.find({ 'replicas.1': { $exists: false } }).limit(5);
    for (const m of manifests) {
      this.log('info', `Manifest ${m._id} has only 1 replica. Initiating autonomous replication...`);
      try {
        const replicaRes = await StorageService.replicate(m.primaryCid);
        m.replicas.push({
          provider: replicaRes.provider,
          cid: replicaRes.cid,
          status: 'active',
          verifiedAt: new Date()
        });
        await m.save();
        this.log('info', `Successfully replicated CID ${m.primaryCid} to ${replicaRes.provider}`);
        
        EventBus.getInstance().publish({
          eventId: `repl_${m._id}_${Date.now()}`,
          type: SystemEventType.STORAGE_REPLICA_CREATED,
          creatorId: m.creatorId,
          agentId: this.role,
          timestamp: new Date().toISOString(),
          data: { manifestId: m._id, cid: replicaRes.cid, provider: replicaRes.provider }
        });
      } catch (err) {
        this.log('error', `Failed to replicate manifest ${m._id}: ${(err as Error).message}`);
      }
    }
  }

  public async executeTask(task: any): Promise<any> {
    if (task.taskType === 'REPLICATE_CID' && task.payload?.cid) {
      return StorageService.replicate(task.payload.cid);
    }
    return { status: 'noop' };
  }
}

