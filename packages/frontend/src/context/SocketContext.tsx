import React, { createContext, useContext, useEffect, useState } from 'react';
import { getSocket } from '../lib/socket';
import { useAuth } from './AuthContext';

export interface AgentLog {
  agentRole: string;
  level: string;
  message: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface BackupProgressUpdate {
  jobId: string;
  progress: number;
  step: string;
  status: string;
  timestamp: string;
}

interface SocketContextType {
  isConnected: boolean;
  events: any[];
  agentLogs: AgentLog[];
  backupProgress: Record<string, BackupProgressUpdate>;
  clearLogs: () => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [events, setEvents] = useState<any[]>([]);
  const [agentLogs, setAgentLogs] = useState<AgentLog[]>([]);
  const [backupProgress, setBackupProgress] = useState<Record<string, BackupProgressUpdate>>({});
  const { user } = useAuth();

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => {
      setIsConnected(true);
      if (user?.creatorId) {
        socket.emit('join_creator_room', user.creatorId);
      }
      if (user?.id) {
        socket.emit('join_user_room', user.id);
      }
    };

    const onDisconnect = () => setIsConnected(false);

    const onSystemEvent = (event: any) => {
      setEvents((prev) => [event, ...prev.slice(0, 99)]);
    };

    const onAgentLog = (log: AgentLog) => {
      setAgentLogs((prev) => [log, ...prev.slice(0, 199)]);
    };

    const onBackupProgress = (data: BackupProgressUpdate) => {
      setBackupProgress((prev) => ({
        ...prev,
        [data.jobId]: data
      }));
    };

    const onReconcile = (recent: any[]) => {
      if (Array.isArray(recent)) {
        setEvents((prev) => [...recent.reverse(), ...prev].slice(0, 100));
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('system_event', onSystemEvent);
    socket.on('creator_event', onSystemEvent);
    socket.on('agent_log', onAgentLog);
    socket.on('backup_progress', onBackupProgress);
    socket.on('reconcile_events', onReconcile);

    if (socket.connected) {
      onConnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('system_event', onSystemEvent);
      socket.off('creator_event', onSystemEvent);
      socket.off('agent_log', onAgentLog);
      socket.off('backup_progress', onBackupProgress);
      socket.off('reconcile_events', onReconcile);
    };
  }, [user]);

  const clearLogs = () => setAgentLogs([]);

  return (
    <SocketContext.Provider value={{ isConnected, events, agentLogs, backupProgress, clearLogs }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
};

