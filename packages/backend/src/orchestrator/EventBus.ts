import { EventEmitter } from 'events';
import { SystemEventType, SystemEventPayload } from '@creatorvault/shared';
import { AgentEvent, AuditLog } from '../models';
import { SocketServer } from '../sockets/socket.server';

export class EventBus extends EventEmitter {
  private static instance: EventBus;

  private constructor() {
    super();
    this.setMaxListeners(100);
  }

  public static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  /**
   * Publish an event into the ecosystem, persisting it and broadcasting over WebSockets
   */
  public async publish(event: SystemEventPayload): Promise<void> {
    // 1. Emit locally for agent listeners
    this.emit(event.type, event);
    this.emit('*', event);

    // 2. Broadcast to connected WebSocket clients via SocketServer
    try {
      SocketServer.broadcastEvent(event);
    } catch (err) {
      // Socket server might be initializing
    }

    // 3. Persist critical events in MongoDB
    try {
      if (
        event.type.includes('FAIL') ||
        event.type.includes('ALERT') ||
        event.type.includes('COMPLETED') ||
        event.type.includes('CREATED') ||
        event.type.includes('RECOVERY')
      ) {
        await AgentEvent.create({
          agentRole: (event.agentId as any) || 'monitoring_agent',
          eventType: event.type,
          severity: event.type.includes('FAIL') || event.type.includes('ALERT') ? 'warning' : 'info',
          message: `System Event: ${event.type} for Creator ${event.creatorId || 'Global'}`,
          metadata: event.data
        });
      }
    } catch (err) {
      console.warn('[EventBus] Could not persist event to DB:', (err as Error).message);
    }
  }
}

