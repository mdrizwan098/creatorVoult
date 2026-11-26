import request from 'supertest';
import { app, httpServer } from '../src/index';
import { connectDatabase, disconnectDatabase } from '../src/config/database';
import { CryptoService } from '../src/services/crypto.service';
import { StorageService } from '../src/services/storage.service';
import { DidService } from '../src/services/did.service';
import { AgentOrchestrator } from '../src/orchestrator/AgentOrchestrator';
import { ethers } from 'ethers';

describe('CreatorVault 2.0 Backend & Autonomous Agent Test Suite', () => {
  let authToken = '';
  let testUserId = '';
  let testCreatorId = '';
  let testWallet: ethers.HDNodeWallet;

  beforeAll(async () => {
    process.env.USE_MEMORY_DB = 'true';
    await connectDatabase();
    await AgentOrchestrator.getInstance().startAll();
    testWallet = ethers.Wallet.createRandom();
  });

  afterAll(async () => {
    await AgentOrchestrator.getInstance().stopAll();
    await disconnectDatabase();
    httpServer.close();
  });

  describe('1. Dual Authentication & DID System', () => {
    it('Should register a new creator user', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'alice@creatorvault.test',
          username: 'alice_creator',
          password: 'Password123!',
          displayName: 'Alice Creator'
        });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.creatorId).toContain('creator_alice_creator');
      authToken = res.body.token;
      testUserId = res.body.user.id;
      testCreatorId = res.body.user.creatorId;
    });

    it('Should log in user with password', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'alice@creatorvault.test',
          password: 'Password123!'
        });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
    });

    it('Should generate SIWE challenge and verify cryptographic signature', async () => {
      // 1. Request challenge
      const chalRes = await request(app)
        .post('/api/auth/wallet/challenge')
        .send({
          address: testWallet.address,
          chainId: 1
        });

      expect(chalRes.status).toBe(200);
      expect(chalRes.body.nonce).toBeDefined();
      const message = chalRes.body.message;

      // 2. Sign message with Ethereum private key
      const signature = await testWallet.signMessage(message);

      // 3. Verify on backend
      const verRes = await request(app)
        .post('/api/auth/wallet/verify')
        .send({
          address: testWallet.address,
          signature,
          message
        });

      expect(verRes.status).toBe(200);
      expect(verRes.body.token).toBeDefined();
      expect(verRes.body.wallet.address.toLowerCase()).toBe(testWallet.address.toLowerCase());
    });

    it('Should create W3C compliant DID document and on-chain commitment', async () => {
      const res = await request(app)
        .post('/api/auth/did/create')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          publicKey: testWallet.signingKey.publicKey
        });

      expect(res.status).toBe(200);
      expect(res.body.didDocument.id).toContain('did:creator:');
      expect(res.body.onChainProof.transactionHash).toBeDefined();
      expect(res.body.onChainProof.verifiedOnChain).toBe(true);
    });
  });

  describe('2. Client-Side & Backend AES-256-GCM Encryption', () => {
    it('Should encrypt and decrypt buffer accurately using AES-256-GCM', () => {
      const payload = Buffer.from('Confidential Creator Intellectual Property 2026');
      const encrypted = CryptoService.encryptAesGcm(payload);

      expect(encrypted.encryptedData.length).toBeGreaterThan(0);
      expect(encrypted.iv.length).toBe(24); // 12 bytes hex
      expect(encrypted.authTag.length).toBe(32); // 16 bytes hex

      const decrypted = CryptoService.decryptAesGcm(
        encrypted.encryptedData,
        encrypted.iv,
        encrypted.authTag
      );

      expect(decrypted.toString()).toBe(payload.toString());
    });
  });

  describe('3. Decentralized Storage, Upload & Multi-Provider Replication', () => {
    let uploadedContentId = '';
    let primaryCid = '';

    it('Should upload content, encrypt it, and trigger autonomous backup pipeline', async () => {
      const res = await request(app)
        .post('/api/content/upload')
        .set('Authorization', `Bearer ${authToken}`)
        .field('title', 'Decentralized Master Track 01')
        .field('contentType', 'audio')
        .field('description', 'Master WAV audio file')
        .attach('file', Buffer.from('RIFF....WAVEfmt ....dataAudioPayload2026'), 'track01.wav');

      expect(res.status).toBe(201);
      expect(res.body.contentItem.status).toBe('detected');
      expect(res.body.contentItem.originalChecksumSha256).toBeDefined();
      expect(res.body.backupJob).toBeDefined();
      uploadedContentId = res.body.contentItem._id;

      // Allow autonomous BackupAgent tick to process the job
      await new Promise(r => setTimeout(r, 1500));

      // Check updated item status
      const itemRes = await request(app)
        .get(`/api/content/${uploadedContentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(itemRes.status).toBe(200);
      expect(['backed_up', 'verified']).toContain(itemRes.body.content.status);
      expect(itemRes.body.content.primaryCid).toBeDefined();
      expect(itemRes.body.manifest).toBeDefined();
      expect(itemRes.body.proof).toBeDefined();
      primaryCid = itemRes.body.content.primaryCid;
    });

    it('Should verify content integrity via VerificationAgent', async () => {
      const orchestrator = AgentOrchestrator.getInstance();
      const result = await orchestrator.dispatchTask('verification_agent', 'VERIFY_ITEM', {
        contentId: uploadedContentId
      });

      expect(result).toBe(true);

      const checkRes = await request(app)
        .get(`/api/content/${uploadedContentId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(checkRes.body.content.status).toBe('verified');
    });

    it('Should handle storage provider failure and retrieve from secondary replica', async () => {
      // 1. Simulate primary local IPFS node failure
      await request(app)
        .post('/api/storage/simulate-failure')
        .send({ providerId: 'ipfs_local', offline: true });

      // 2. Retrieve content through StorageService (should failover to replica seamlessly)
      const data = await StorageService.retrieve(primaryCid);
      expect(data).toBeDefined();
      expect(data.length).toBeGreaterThan(0);

      // 3. Restore provider
      await request(app)
        .post('/api/storage/simulate-failure')
        .send({ providerId: 'ipfs_local', offline: false });
    });
  });

  describe('4. Autonomous Agent Management & Disaster Recovery', () => {
    it('Should report active status of all 8 agents', async () => {
      const res = await request(app)
        .get('/api/agents/status')
        .set('Authorization', `Bearer ${authToken}`);

      expect(res.status).toBe(200);
      expect(res.body.agentCount).toBe(8);
      expect(res.body.agents.map((a: any) => a.role)).toEqual(
        expect.arrayContaining([
          'backup_agent',
          'verification_agent',
          'storage_agent',
          'identity_agent',
          'monitoring_agent',
          'recovery_agent',
          'audience_agent',
          'security_agent'
        ])
      );
    });

    it('Should create recovery plan and run autonomous restore', async () => {
      const planRes = await request(app)
        .post('/api/recovery/plans')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          planName: 'Primary Disaster Recovery Vault',
          trustedContacts: ['guardian1@vault.test', 'guardian2@vault.test'],
          shardCount: 5,
          requiredShards: 3
        });

      expect(planRes.status).toBe(201);
      expect(planRes.body.planName).toBe('Primary Disaster Recovery Vault');

      const restoreRes = await request(app)
        .post('/api/recovery/restore')
        .set('Authorization', `Bearer ${authToken}`);

      expect(restoreRes.status).toBe(200);
      expect(restoreRes.body.result.totalRestored).toBeGreaterThanOrEqual(1);
    });

    it('Should manage audience subscriptions and export connections', async () => {
      // 1. Subscribe
      const subRes = await request(app)
        .post('/api/audience/subscribe')
        .send({
          creatorId: testCreatorId,
          subscriberEmail: 'supporter@vault.test',
          tier: 'supporter',
          consentProof: 'sig_0xabcdef123456789'
        });

      expect(subRes.status).toBe(201);

      // 2. Export
      const exportRes = await request(app)
        .get('/api/audience/export')
        .set('Authorization', `Bearer ${authToken}`);

      expect(exportRes.status).toBe(200);
      expect(exportRes.body.count).toBeGreaterThanOrEqual(1);
      expect(exportRes.body.subscribers[0].email).toBe('supporter@vault.test');
    });
  });
});
