import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import { SystemEventPayload, SystemEventType } from '@creatorvault/shared';
import { config } from '../config';

export class SocketServer {
  private static io: SocketIOServer | null = null;
  private static recentEventsBuffer: SystemEventPayload[] = [];
  private static readonly MAX_BUFFER_SIZE = 100;

  public static initialize(httpServer: HttpServer): SocketIOServer {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: '*', // Allow development frontend
        methods: ['GET', 'POST'],
      },
      transports: ['websocket', 'polling'],
      pingTimeout: 30000,
      pingInterval: 10000,
    });

    this.io.on('connection', (socket: Socket) => {
      console.log(`[Socket] Client connected: ${socket.id}`);

      // Allow joining creator or user specific rooms
      socket.on('join_creator_room', (creatorId: string) => {
        if (creatorId) {
          socket.join(`creator:${creatorId}`);
          console.log(`[Socket] ${socket.id} joined room creator:${creatorId}`);
        }
      });

      socket.on('join_user_room', (userId: string) => {
        if (userId) {
          socket.join(`user:${userId}`);
          console.log(`[Socket] ${socket.id} joined room user:${userId}`);
        }
      });

      // Send recent events for missed event reconciliation
      socket.emit('reconcile_events', this.recentEventsBuffer.slice(-20));

      socket.on('disconnect', (reason) => {
        console.log(`[Socket] Client disconnected: ${socket.id} (${reason})`);
      });
    });

    return this.io;
  }

  public static getIO(): SocketIOServer {
    if (!this.io) {
      throw new Error('Socket.IO server has not been initialized');
    }
    return this.io;
  }

  public static broadcastEvent(event: SystemEventPayload): void {
    if (!this.io) return;

    // Maintain recent events buffer for reconnection reconciliation
    this.recentEventsBuffer.push(event);
    if (this.recentEventsBuffer.length > this.MAX_BUFFER_SIZE) {
      this.recentEventsBuffer.shift();
    }

    // Broadcast globally
    this.io.emit('system_event', event);

    // Target specific user or creator room if specified
    if (event.userId) {
      this.io.to(`user:${event.userId}`).emit('user_event', event);
    }
    if (event.creatorId) {
      this.io.to(`creator:${event.creatorId}`).emit('creator_event', event);
    }
  }

  public static emitAgentLog(log: {
    agentRole: string;
    level: string;
    message: string;
    timestamp: string;
    metadata?: Record<string, any>;
  }) {
    if (!this.io) return;
    this.io.emit('agent_log', log);
  }

  public static emitBackupProgress(jobId: string, progress: number, step: string, status: string) {
    if (!this.io) return;
    this.io.emit('backup_progress', { jobId, progress, step, status, timestamp: new Date().toISOString() });
  }
}

