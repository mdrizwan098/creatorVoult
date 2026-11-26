import { BaseAgent } from './BaseAgent';
import { AgentRole, SystemEventType } from '@creatorvault/shared';
import { AgentTask, AuditLog, User } from '../models';
import { EventBus } from '../orchestrator/EventBus';

export class SecurityAgent extends BaseAgent {
  public role: AgentRole = 'security_agent';
  public name = 'Security & Threat Quarantine Sentinel';
  protected checkIntervalMs = 15000;

  public async tick(): Promise<void> {
    // 1. Detect repeated failed login or authentication attempts in AuditLog (last 15 mins)
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    const failedLogins = await AuditLog.aggregate([
      {
        $match: {
          action: 'LOGIN_FAILED',
          status: 'failure',
          createdAt: { $gte: fifteenMinutesAgo }
        }
      },
      {
        $group: {
          _id: '$ipAddress',
          count: { $sum: 1 }
        }
      },
      {
        $match: {
          count: { $gte: 5 }
        }
      }
    ]);

    for (const fl of failedLogins) {
      this.log('critical', `Brute force attempt detected from IP ${fl._id} (${fl.count} failed attempts)`);
      EventBus.getInstance().publish({
        eventId: `sec_alert_ip_${fl._id}_${Date.now()}`,
        type: SystemEventType.SECURITY_ALERT,
        agentId: this.role,
        timestamp: new Date().toISOString(),
        data: {
          threat: 'BRUTE_FORCE_LOGIN_DETECTED',
          ipAddress: fl._id,
          attemptCount: fl.count
        }
      });
    }

    // 2. Quarantine tasks that have failed more than maxAttempts
    const failingTasks = await AgentTask.find({
      status: 'failed',
      attempt: { $gte: 3 }
    });

    for (const t of failingTasks) {
      t.status = 'quarantined';
      await t.save();
      this.log('warning', `Quarantined malicious or corrupt agent task: ${t._id} (${t.taskType})`);
    }
  }

  public async executeTask(task: any): Promise<any> {
    return { status: 'completed' };
  }
}

