import { Router, Request, Response } from 'express';
import { StorageService } from '../services/storage.service';
import { EventBus } from '../orchestrator/EventBus';
import { SystemEventType } from '@creatorvault/shared';

export const storageRouter = Router();

/**
 * Get all decentralized storage provider statuses
 */
storageRouter.get('/providers', async (req: Request, res: Response) => {
  try {
    const providers = await StorageService.getProvidersStatus();
    const result = providers.map(p => ({
      ...p,
      available: StorageService.simulatedOfflineProviders.has(p.id) ? false : p.available,
      status: StorageService.simulatedOfflineProviders.has(p.id) ? 'offline (simulated)' : p.status
    }));

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Retrieve content directly by IPFS CID
 */
storageRouter.get('/ipfs/:cid', async (req: Request, res: Response) => {
  try {
    const { cid } = req.params;
    if (StorageService.simulatedOfflineProviders.has('ipfs_local')) {
      res.status(503).json({ error: 'Primary local IPFS provider is currently offline or unreachable.' });
      return;
    }
    const data = await StorageService.retrieve(cid);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(data);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

/**
 * Retrieve content directly from secondary replica
 */
storageRouter.get('/replica/:cid', async (req: Request, res: Response) => {
  try {
    const { cid } = req.params;
    const data = await StorageService.retrieve(cid);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.send(data);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

/**
 * Simulate or toggle storage provider downtime (for failover verification)
 */
storageRouter.post('/simulate-failure', (req: Request, res: Response) => {
  const { providerId, offline } = req.body;
  if (!providerId) {
    res.status(400).json({ error: 'providerId required' });
    return;
  }

  if (offline) {
    StorageService.simulatedOfflineProviders.add(providerId);
    EventBus.getInstance().publish({
      eventId: `prov_drop_${providerId}_${Date.now()}`,
      type: SystemEventType.STORAGE_PROVIDER_FAILED,
      agentId: 'monitoring_agent',
      timestamp: new Date().toISOString(),
      data: { providerId, reason: 'Manual failover drill simulation' }
    });
  } else {
    StorageService.simulatedOfflineProviders.delete(providerId);
  }

  res.json({
    providerId,
    simulatedOffline: StorageService.simulatedOfflineProviders.has(providerId),
    message: offline ? `Provider ${providerId} simulated as offline.` : `Provider ${providerId} restored.`
  });
});
