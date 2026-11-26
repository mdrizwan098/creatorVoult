import React, { useEffect, useState, useRef } from 'react';
import {
  Terminal as TerminalIcon,
  Filter,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle,
  AlertTriangle,
  AlertOctagon,
  Info
} from 'lucide-react';
import { api } from '../lib/api';
import { useSocket, AgentLog } from '../context/SocketContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const LiveAgentLogs: React.FC = () => {
  const { agentLogs: liveLogs, clearLogs } = useSocket();
  const [historicalLogs, setHistoricalLogs] = useState<AgentLog[]>([]);
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [search, setSearch] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const fetchHistory = async () => {
    try {
      const res = await api.get('/agents/logs', {
        params: { role: selectedRole !== 'all' ? selectedRole : undefined, limit: 100 }
      });
      setHistoricalLogs(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch historical logs:', err);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [selectedRole]);

  // Combine live and historical logs
  const combinedLogs = [...liveLogs, ...historicalLogs].filter((log, idx, arr) => {
    // Basic deduplication by message + timestamp
    return arr.findIndex(l => l.message === log.message && l.timestamp === log.timestamp) === idx;
  });

  const filteredLogs = combinedLogs.filter((log) => {
    if (selectedRole !== 'all' && log.agentRole !== selectedRole) return false;
    if (selectedSeverity !== 'all' && log.level !== selectedSeverity) return false;
    if (search && !log.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    if (autoScroll && terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [filteredLogs, autoScroll]);

  const getSeverityBadge = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'critical':
      case 'error':
        return <Badge variant="error">ERROR</Badge>;
      case 'warning':
        return <Badge variant="warning">WARN</Badge>;
      default:
        return <Badge variant="cyan">INFO</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Live Agent Logs
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real-Time Diagnostic & Sentinel Execution Audit Stream
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={clearLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-indigo-950 hover:bg-slate-800 text-slate-300 text-xs transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Buffer</span>
          </button>
          <button
            onClick={fetchHistory}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-cyan-300 text-xs transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Terminal Filters */}
      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-3 text-xs">
        <div className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search terminal logs..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs font-mono transition"
          />
        </div>

        <select
          value={selectedRole}
          onChange={(e) => setSelectedRole(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-slate-300 focus:outline-none"
        >
          <option value="all">All Agents</option>
          <option value="backup_agent">Backup Agent</option>
          <option value="verification_agent">Verification Agent</option>
          <option value="storage_agent">Storage Agent</option>
          <option value="identity_agent">Identity Agent</option>
          <option value="monitoring_agent">Monitoring Agent</option>
          <option value="recovery_agent">Recovery Agent</option>
          <option value="audience_agent">Audience Agent</option>
          <option value="security_agent">Security Agent</option>
        </select>

        <select
          value={selectedSeverity}
          onChange={(e) => setSelectedSeverity(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-slate-300 focus:outline-none"
        >
          <option value="all">All Severities</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="error">Error</option>
          <option value="critical">Critical</option>
        </select>

        <label className="flex items-center gap-2 cursor-pointer select-none text-slate-300">
          <input
            type="checkbox"
            checked={autoScroll}
            onChange={(e) => setAutoScroll(e.target.checked)}
            className="rounded border-indigo-950 bg-slate-900 text-indigo-600 focus:ring-0"
          />
          <span>Auto-Scroll</span>
        </label>
      </div>

      {/* Terminal Display */}
      <div className="bg-[#05070f] border border-indigo-950 rounded-2xl p-5 font-mono text-xs shadow-2xl h-[600px] overflow-y-auto flex flex-col justify-between">
        <div className="space-y-2">
          {filteredLogs.length === 0 ? (
            <p className="text-slate-600 italic">No logs recorded matching current criteria...</p>
          ) : (
            filteredLogs.map((log, index) => (
              <div
                key={index}
                className="py-1 px-2 rounded hover:bg-slate-900/60 flex items-start gap-3 transition font-mono leading-relaxed"
              >
                <span className="text-slate-600 shrink-0 select-none">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
                <span className="text-cyan-400 font-bold shrink-0">
                  [{log.agentRole.toUpperCase()}]
                </span>
                <span className="shrink-0">{getSeverityBadge(log.level)}</span>
                <span className="text-slate-200 break-all">{log.message}</span>
              </div>
            ))
          )}
          <div ref={terminalEndRef} />
        </div>
      </div>
    </div>
  );
};

