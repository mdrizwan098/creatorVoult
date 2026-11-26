import { BaseAgent } from './BaseAgent';
import { AgentRole, SystemEventType } from '@creatorvault/shared';
import { Identity, SocialAccount, User } from '../models';
import { EventBus } from '../orchestrator/EventBus';

export class IdentityAgent extends BaseAgent {
  public role: AgentRole = 'identity_agent';
  public name = 'Decentralized Identity Sentinel';
  protected checkIntervalMs = 20000;

  public async tick(): Promise<void> {
    // 1. Audit expired authorizations on social accounts
    const expiredAccounts = await SocialAccount.find({
      status: 'connected',
      tokenExpiresAt: { $lt: new Date() }
    });

    for (const acc of expiredAccounts) {
      acc.status = 'expired';
      await acc.save();
      this.log('warning', `Social account authorization expired for ${acc.platform} (${acc.username})`);
      
      EventBus.getInstance().publish({
        eventId: `exp_auth_${acc._id}`,
        type: SystemEventType.SECURITY_ALERT,
        userId: acc.userId.toString(),
        agentId: this.role,
        timestamp: new Date().toISOString(),
        data: {
          platform: acc.platform,
          username: acc.username,
          message: 'OAuth token expired, please re-authenticate'
        }
      });
    }

    // 2. Validate DID consistency
    const usersWithDid = await User.find({ did: { $exists: true, $ne: null } }).limit(10);
    for (const u of usersWithDid) {
      const identity = await Identity.findOne({ userId: u._id });
      if (!identity) {
        this.log('warning', `Orphan DID record detected for user ${u.username}`);
      }
    }
  }

  public async executeTask(task: any): Promise<any> {
    return { status: 'completed' };
  }
}

