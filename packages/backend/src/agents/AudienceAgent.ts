import { BaseAgent } from './BaseAgent';
import { AgentRole } from '@creatorvault/shared';
import { AudienceConnection } from '../models';

export class AudienceAgent extends BaseAgent {
  public role: AgentRole = 'audience_agent';
  public name = 'Audience Portability & Consent Agent';
  protected checkIntervalMs = 30000;

  public async tick(): Promise<void> {
    // Audit revocations and active subscribers
    const activeSubs = await AudienceConnection.countDocuments({ status: 'active' });
    this.log('info', `Total verified portable audience connections: ${activeSubs}`);
  }

  public async executeTask(task: any): Promise<any> {
    if (task.taskType === 'EXPORT_AUDIENCE' && task.payload?.creatorId) {
      return this.exportAudience(task.payload.creatorId);
    }
    return { status: 'completed' };
  }

  public async exportAudience(creatorId: string) {
    const list = await AudienceConnection.find({ creatorId, status: 'active' });
    this.log('info', `Exported ${list.length} portable audience connections for creator ${creatorId}`);
    return {
      creatorId,
      exportedAt: new Date().toISOString(),
      count: list.length,
      subscribers: list.map(s => ({
        email: s.subscriberEmail,
        wallet: s.subscriberWallet,
        tier: s.tier,
        subscribedAt: s.subscribedAt,
        consentProof: s.consentProof
      }))
    };
  }
}

