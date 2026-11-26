import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { RecoveryPlan } from '../models';
import { RecoveryPlanSchema } from '@creatorvault/shared';
import { AgentOrchestrator } from '../orchestrator/AgentOrchestrator';
import { EventBus } from '../orchestrator/EventBus';
import { SystemEventType } from '@creatorvault/shared';

export const recoveryRouter = Router();

/**
 * List recovery plans for creator
 */
recoveryRouter.get('/plans', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const plans = await RecoveryPlan.find({ creatorId: req.creatorId });
    res.json(plans);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Create a new decentralized recovery policy plan
 */
recoveryRouter.post('/plans', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const parsed = RecoveryPlanSchema.parse(req.body);
    const user = req.user!;

    const plan = await RecoveryPlan.create({
      userId: user._id,
      creatorId: user.creatorId,
      planName: parsed.planName,
      trustedContacts: parsed.trustedContacts,
      shardCount: parsed.shardCount,
      requiredShards: parsed.requiredShards,
      status: 'active',
      lastValidatedAt: new Date()
    });

    res.status(201).json(plan);
  } catch (err: any) {
    res.status(400).json({ error: err.errors || err.message });
  }
});

/**
 * Initiate disaster recovery restore workflow
 */
recoveryRouter.post('/restore', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const orchestrator = AgentOrchestrator.getInstance();

    EventBus.getInstance().publish({
      eventId: `rec_start_${user.creatorId}_${Date.now()}`,
      type: SystemEventType.RECOVERY_STARTED,
      creatorId: user.creatorId,
      agentId: 'recovery_agent',
      timestamp: new Date().toISOString(),
      data: { creatorId: user.creatorId }
    });

    const result = await orchestrator.dispatchTask('recovery_agent', 'INITIATE_RESTORE', {
      creatorId: user.creatorId
    }, { userId: req.userId });

    res.json({
      message: 'Autonomous disaster recovery completed successfully.',
      result
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

