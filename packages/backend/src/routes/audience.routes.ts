import { Router, Request, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { AudienceConnection, User } from '../models';
import { AudienceSubscribeSchema } from '@creatorvault/shared';
import { AgentOrchestrator } from '../orchestrator/AgentOrchestrator';

export const audienceRouter = Router();

/**
 * Public Creator Profile Info
 */
audienceRouter.get('/profile/:creatorId', async (req: Request, res: Response) => {
  try {
    const { creatorId } = req.params;
    const user = await User.findOne({ creatorId }).select('-passwordHash -twoFactorSecret');
    if (!user) {
      res.status(404).json({ error: 'Creator not found.' });
      return;
    }

    const subscriberCount = await AudienceConnection.countDocuments({ creatorId, status: 'active' });

    res.json({
      creatorId: user.creatorId,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      did: user.did,
      subscriberCount,
      createdAt: user.createdAt
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get Portable Audience List for creator
 */
audienceRouter.get('/subscribers', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const list = await AudienceConnection.find({ creatorId: req.creatorId, status: 'active' })
      .sort({ subscribedAt: -1 });
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Voluntary audience subscription with independent cryptographic consent
 */
audienceRouter.post('/subscribe', async (req: Request, res: Response) => {
  try {
    const parsed = AudienceSubscribeSchema.parse(req.body);

    const connection = await AudienceConnection.create({
      creatorId: parsed.creatorId,
      subscriberEmail: parsed.subscriberEmail,
      subscriberWallet: parsed.subscriberWallet,
      tier: parsed.tier,
      status: 'active',
      consentProof: parsed.consentProof,
      subscribedAt: new Date()
    });

    res.status(201).json({
      message: 'Subscribed with verified consent.',
      connection
    });
  } catch (err: any) {
    res.status(400).json({ error: err.errors || err.message });
  }
});

/**
 * Export Audience as Portable JSON/CSV
 */
audienceRouter.get('/export', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const orchestrator = AgentOrchestrator.getInstance();
    const exportResult = await orchestrator.dispatchTask('audience_agent', 'EXPORT_AUDIENCE', {
      creatorId: req.creatorId
    }, { userId: req.userId });

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="creatorvault_audience_${req.creatorId}.json"`);
    res.send(JSON.stringify(exportResult, null, 2));
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Revoke audience connection
 */
audienceRouter.post('/revoke/:id', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const conn = await AudienceConnection.findOneAndUpdate(
      { _id: req.params.id, creatorId: req.creatorId },
      { status: 'revoked', revokedAt: new Date() },
      { new: true }
    );
    if (!conn) {
      res.status(404).json({ error: 'Connection record not found' });
      return;
    }
    res.json({ message: 'Subscriber connection revoked.', connection: conn });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

