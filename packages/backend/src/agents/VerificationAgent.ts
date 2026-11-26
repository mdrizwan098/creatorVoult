import { BaseAgent } from './BaseAgent';
import { AgentRole, SystemEventType } from '@creatorvault/shared';
import { ContentItem } from '../models';
import { StorageService } from '../services/storage.service';
import { EventBus } from '../orchestrator/EventBus';

export class VerificationAgent extends BaseAgent {
  public role: AgentRole = 'verification_agent';
  public name = 'Integrity Verification Agent';
  protected checkIntervalMs = 12000;

  public async tick(): Promise<void> {
    // Look for backed_up content that hasn't been verified yet
    const unverified = await ContentItem.findOne({
      status: 'backed_up',
      primaryCid: { $exists: true, $ne: null }
    }).sort({ updatedAt: 1 });

    if (unverified && unverified.primaryCid) {
      await this.verifyContentItem(unverified);
    }
  }

  public async executeTask(task: any): Promise<any> {
    if (task.taskType === 'VERIFY_ITEM' && task.payload?.contentId) {
      const item = await ContentItem.findById(task.payload.contentId);
      if (item) return this.verifyContentItem(item);
    }
    return { status: 'noop' };
  }

  public async verifyContentItem(content: any): Promise<boolean> {
    this.log('info', `Verifying cryptographic integrity for content ${content._id} (CID: ${content.primaryCid})`);

    try {
      const integrity = await StorageService.verifyIntegrity(
        content.primaryCid,
        content.encryptedChecksumSha256
      );

      if (integrity.valid) {
        content.status = 'verified';
        await content.save();
        this.log('info', `Integrity Verified: SHA-256 match confirmed for content ${content._id}`);

        EventBus.getInstance().publish({
          eventId: `verify_${content._id}`,
          type: SystemEventType.CONTENT_VERIFIED,
          creatorId: content.creatorId,
          agentId: this.role,
          timestamp: new Date().toISOString(),
          data: {
            contentId: content._id,
            cid: content.primaryCid,
            checksum: integrity.actualChecksum
          }
        });
        return true;
      } else {
        this.log('critical', `CHECKSUM MISMATCH for content ${content._id}! Expected: ${content.encryptedChecksumSha256}, Actual: ${integrity.actualChecksum}`);
        EventBus.getInstance().publish({
          eventId: `alert_${content._id}`,
          type: SystemEventType.SECURITY_ALERT,
          creatorId: content.creatorId,
          agentId: this.role,
          timestamp: new Date().toISOString(),
          data: {
            issue: 'CHECKSUM_INTEGRITY_MISMATCH',
            contentId: content._id,
            primaryCid: content.primaryCid
          }
        });
        return false;
      }
    } catch (err) {
      this.log('error', `Failed to verify content ${content._id}: ${(err as Error).message}`);
      return false;
    }
  }
}

