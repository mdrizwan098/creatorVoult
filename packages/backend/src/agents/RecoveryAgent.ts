import { BaseAgent } from './BaseAgent';
import { AgentRole, SystemEventType } from '@creatorvault/shared';
import { RecoveryPlan, ContentItem } from '../models';
import { CryptoService } from '../services/crypto.service';
import { StorageService } from '../services/storage.service';
import { EventBus } from '../orchestrator/EventBus';

export class RecoveryAgent extends BaseAgent {
  public role: AgentRole = 'recovery_agent';
  public name = 'Decentralized Disaster Recovery Agent';
  protected checkIntervalMs = 25000;

  public async tick(): Promise<void> {
    // Monitor active recovery plans
    const inRecoveryPlans = await RecoveryPlan.find({ status: 'in_recovery' });
    for (const plan of inRecoveryPlans) {
      this.log('warning', `Recovery Plan ${plan.planName} (${plan._id}) is in active recovery mode`);
    }
  }

  public async executeTask(task: any): Promise<any> {
    if (task.taskType === 'INITIATE_RESTORE' && task.payload?.creatorId) {
      return this.restoreAllContentForCreator(task.payload.creatorId);
    }
    return { status: 'completed' };
  }

  /**
   * Autonomous restoration workflow from verified independent replicas
   */
  public async restoreAllContentForCreator(creatorId: string) {
    this.log('info', `Starting autonomous content restoration for creator: ${creatorId}`);
    const items = await ContentItem.find({ creatorId, primaryCid: { $exists: true } });
    const restoredResults = [];

    for (const item of items) {
      try {
        if (!item.primaryCid) continue;
        const retrievedBuffer = await StorageService.retrieve(item.primaryCid);
        const checksum = CryptoService.sha256(retrievedBuffer);

        restoredResults.push({
          contentId: item._id,
          title: item.title,
          cid: item.primaryCid,
          size: retrievedBuffer.length,
          verified: checksum === item.encryptedChecksumSha256
        });
      } catch (err) {
        this.log('error', `Failed to restore content ${item._id}: ${(err as Error).message}`);
      }
    }

    EventBus.getInstance().publish({
      eventId: `restore_${creatorId}_${Date.now()}`,
      type: SystemEventType.RECOVERY_COMPLETED,
      creatorId,
      agentId: this.role,
      timestamp: new Date().toISOString(),
      data: { totalRestored: restoredResults.length, items: restoredResults }
    });

    return { totalRestored: restoredResults.length, items: restoredResults };
  }
}

