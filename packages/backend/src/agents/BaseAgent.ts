import { AgentRole } from '@creatorvault/shared';
import { AgentEvent, AgentTask } from '../models';
import { SocketServer } from '../sockets/socket.server';
import { EventBus } from '../orchestrator/EventBus';

export abstract class BaseAgent {
  public abstract role: AgentRole;
  public abstract name: string;
  public isRunning: boolean = true;
  public isPaused: boolean = false;
  protected checkIntervalMs: number = 10000;
  protected intervalTimer: NodeJS.Timeout | null = null;

  public async start(): Promise<void> {
    this.isRunning = true;
    this.isPaused = false;
    this.log('info', `${this.name} started.`);
    this.startLoop();
  }

  public async pause(): Promise<void> {
    this.isPaused = true;
    this.log('warning', `${this.name} paused.`);
  }

  public async resume(): Promise<void> {
    this.isPaused = false;
    this.log('info', `${this.name} resumed.`);
  }

  public async stop(): Promise<void> {
    this.isRunning = false;
    if (this.intervalTimer) {
      clearInterval(this.intervalTimer);
      this.intervalTimer = null;
    }
    this.log('warning', `${this.name} stopped.`);
  }

  protected startLoop(): void {
    if (this.intervalTimer) clearInterval(this.intervalTimer);
    this.intervalTimer = setInterval(async () => {
      if (this.isRunning && !this.isPaused) {
        try {
          await this.tick();
        } catch (err) {
          this.log('error', `Error during agent loop: ${(err as Error).message}`);
        }
      }
    }, this.checkIntervalMs);
  }

  public abstract tick(): Promise<void>;

  public abstract executeTask(task: any): Promise<any>;

  public log(severity: 'info' | 'warning' | 'error' | 'critical', message: string, metadata?: Record<string, any>) {
    const timestamp = new Date().toISOString();
    console.log(`[AGENT:${this.role.toUpperCase()}] [${severity.toUpperCase()}] ${message}`);

    // Real-time WebSocket emission
    SocketServer.emitAgentLog({
      agentRole: this.role,
      level: severity,
      message,
      timestamp,
      metadata
    });

    // Fire and forget persistence
    AgentEvent.create({
      agentRole: this.role,
      eventType: `${this.role.toUpperCase()}_LOG`,
      severity,
      message,
      metadata
    }).catch(() => {});
  }

  public getStatus() {
    return {
      role: this.role,
      name: this.name,
      status: !this.isRunning ? 'stopped' : this.isPaused ? 'paused' : 'active',
      checkIntervalMs: this.checkIntervalMs
    };
  }
}

