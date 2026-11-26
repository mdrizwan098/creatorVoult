import { AgentRole, SystemEventType, SystemEventPayload } from '@creatorvault/shared';
import {
  BaseAgent,
  BackupAgent,
  VerificationAgent,
  StorageAgent,
  IdentityAgent,
  MonitoringAgent,
  RecoveryAgent,
  AudienceAgent,
  SecurityAgent
} from '../agents';
import { AgentTask, Permission, AuditLog } from '../models';
import { EventBus } from './EventBus';
import { SocketServer } from '../sockets/socket.server';

export class AgentOrchestrator {
  private static instance: AgentOrchestrator;
  private agents: Map<AgentRole, BaseAgent> = new Map();
  private emergencyStopped: boolean = false;

  private constructor() {
    this.registerAgents();
    this.subscribeToEvents();
  }

  public static getInstance(): AgentOrchestrator {
    if (!AgentOrchestrator.instance) {
      AgentOrchestrator.instance = new AgentOrchestrator();
    }
    return AgentOrchestrator.instance;
  }

  private registerAgents() {
    this.agents.set('backup_agent', new BackupAgent());
    this.agents.set('verification_agent', new VerificationAgent());
    this.agents.set('storage_agent', new StorageAgent());
    this.agents.set('identity_agent', new IdentityAgent());
    this.agents.set('monitoring_agent', new MonitoringAgent());
    this.agents.set('recovery_agent', new RecoveryAgent());
    this.agents.set('audience_agent', new AudienceAgent());
    this.agents.set('security_agent', new SecurityAgent());
  }

  public async startAll() {
    console.log('[Orchestrator] Starting autonomous agent network...');
    for (const [role, agent] of this.agents.entries()) {
      await agent.start();
    }
    console.log(`[Orchestrator] ${this.agents.size} autonomous agents running.`);
  }

  public async stopAll() {
    for (const [role, agent] of this.agents.entries()) {
      await agent.stop();
    }
    console.log('[Orchestrator] All autonomous agents stopped.');
  }

  public emergencyStop() {
    this.emergencyStopped = true;
    for (const agent of this.agents.values()) {
      agent.pause();
    }
    console.warn('[Orchestrator] EMERGENCY STOP TRIGGERED. All agents paused.');
    SocketServer.broadcastEvent({
      eventId: `emergency_stop_${Date.now()}`,
      type: SystemEventType.SECURITY_ALERT,
      timestamp: new Date().toISOString(),
      data: { message: 'Emergency stop initiated by administrator' }
    });
  }

  public resumeFromEmergency() {
    this.emergencyStopped = false;
    for (const agent of this.agents.values()) {
      agent.resume();
    }
    console.log('[Orchestrator] Emergency stop cleared. Agents resumed.');
  }

  public isEmergencyStopped(): boolean {
    return this.emergencyStopped;
  }

  public getAgent(role: AgentRole): BaseAgent | undefined {
    return this.agents.get(role);
  }

  public getAllAgentsStatus() {
    return Array.from(this.agents.values()).map(a => a.getStatus());
  }

  /**
   * Capability validation: Ensure agent or caller is authorized
   */
  public async validateCapability(userId: string | undefined, agentRole: AgentRole, requiredCapability: string): Promise<boolean> {
    if (!userId) return true; // System-level task
    const permission = await Permission.findOne({ userId, agentId: agentRole, revoked: false });
    if (!permission) return true; // Default capabilities permitted unless explicitly revoked
    return permission.capabilities.includes(requiredCapability as any);
  }

  /**
   * Dispatch an autonomous task with retries, timeout, and dead-letter handling
   */
  public async dispatchTask(
    agentRole: AgentRole,
    taskType: string,
    payload: Record<string, any>,
    options: { userId?: string; priority?: number; maxAttempts?: number } = {}
  ): Promise<any> {
    if (this.emergencyStopped) {
      throw new Error('Orchestrator is in EMERGENCY STOP mode. Cannot execute tasks.');
    }

    const agent = this.agents.get(agentRole);
    if (!agent) {
      throw new Error(`Agent not registered: ${agentRole}`);
    }

    // Create persistent AgentTask record
    const task = await AgentTask.create({
      agentRole,
      userId: options.userId,
      taskType,
      payload,
      status: 'pending',
      priority: options.priority || 5,
      attempt: 0,
      maxAttempts: options.maxAttempts || 3
    });

    try {
      task.status = 'in_progress';
      task.attempt += 1;
      task.executedAt = new Date();
      await task.save();

      // Execute task
      const result = await agent.executeTask(task);

      task.status = 'completed';
      task.result = result;
      task.completedAt = new Date();
      await task.save();

      return result;
    } catch (err) {
      task.error = (err as Error).message;
      if (task.attempt >= task.maxAttempts) {
        task.status = 'failed';
        agent.log('error', `Task ${task._id} permanently failed after ${task.attempt} attempts: ${(err as Error).message}`);
      } else {
        task.status = 'pending';
        // Exponential backoff
        const delayMs = Math.pow(2, task.attempt) * 1000;
        task.scheduledFor = new Date(Date.now() + delayMs);
      }
      await task.save();
      throw err;
    }
  }

  private subscribeToEvents() {
    const bus = EventBus.getInstance();

    // Trigger backup when new content is detected
    bus.on(SystemEventType.NEW_CONTENT_DETECTED, async (event: SystemEventPayload) => {
      console.log(`[Orchestrator] Handling NEW_CONTENT_DETECTED for content: ${event.data?.contentId}`);
      try {
        await this.dispatchTask('backup_agent', 'TRIGGER_BACKUP', {
          jobId: event.data?.jobId,
          contentId: event.data?.contentId
        }, { userId: event.userId });
      } catch (err) {
        console.error('[Orchestrator] Backup trigger failed:', err);
      }
    });

    // Trigger verification after backup completion
    bus.on(SystemEventType.BACKUP_COMPLETED, async (event: SystemEventPayload) => {
      console.log(`[Orchestrator] Handling BACKUP_COMPLETED, scheduling verification for: ${event.data?.contentId}`);
      try {
        await this.dispatchTask('verification_agent', 'VERIFY_ITEM', {
          contentId: event.data?.contentId
        }, { userId: event.userId });
      } catch (err) {
        console.error('[Orchestrator] Verification trigger failed:', err);
      }
    });
  }
}

