import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Play,
  Pause,
  Square,
  AlertOctagon,
  RefreshCw,
  Terminal,
  Activity,
  Zap,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const AgentCenter: React.FC = () => {
  const [agents, setAgents] = useState<any[]>([]);
  const [emergencyStopped, setEmergencyStopped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const fetchAgents = async () => {
    try {
      const res = await api.get('/agents/status');
      setAgents(res.data.agents || []);
      setEmergencyStopped(res.data.emergencyStopped || false);
    } catch (err) {
      console.warn('Failed to load agents status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleAction = async (agentRole: string, action: string, taskType?: string) => {
    try {
      const res = await api.post('/agents/action', {
        agentRole,
        action,
        taskType
      });
      setMsg(res.data.message || `Action ${action} executed.`);
      await fetchAgents();
    } catch (err: any) {
      alert(err.message || 'Action failed');
    }
  };

  const toggleEmergencyStop = async () => {
    const action = emergencyStopped ? 'resume_all' : 'emergency_stop';
    if (!emergencyStopped && !window.confirm('Activate protocol-wide Emergency Stop? All 8 autonomous agents will pause execution.')) {
      return;
    }
    try {
      const res = await api.post('/agents/action', { action });
      setMsg(res.data.message);
      await fetchAgents();
    } catch (err: any) {
      alert(err.message || 'Emergency action failed');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Autonomous Agent Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Real Executable Sentinel Daemons with Capability-Based Orchestration
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleEmergencyStop}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-lg ${
              emergencyStopped
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                : 'bg-rose-600/90 hover:bg-rose-600 text-white animate-pulse'
            }`}
          >
            <AlertOctagon className="w-4 h-4" />
            <span>{emergencyStopped ? 'Resume All Agents' : 'Emergency Stop'}</span>
          </button>
          <Link
            to="/logs"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-indigo-300 text-xs font-semibold transition"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Live Terminal</span>
          </Link>
        </div>
      </div>

      {msg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {emergencyStopped && (
        <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/40 text-rose-400 text-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-bold text-sm">EMERGENCY PROTOCOL ACTIVE</p>
              <p className="text-rose-400/80 mt-0.5">All autonomous tasks, background loops, and replication daemons are halted.</p>
            </div>
          </div>
          <button
            onClick={toggleEmergencyStop}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-500 transition"
          >
            Resume Network
          </button>
        </div>
      )}

      {/* Agents Grid (All 8 Sentinels) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {agents.map((agent) => (
          <div
            key={agent.role}
            className="glass-card rounded-2xl p-5 border border-indigo-500/15 hover:border-indigo-500/40 transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-cyan-400">
                  <Bot className="w-4 h-4" />
                </div>
                <Badge variant={agent.status === 'active' ? 'success' : 'warning'}>
                  {agent.status}
                </Badge>
              </div>

              <h3 className="text-sm font-bold text-white leading-tight">{agent.name}</h3>
              <p className="text-[10px] font-mono text-slate-400 mt-1">{agent.role}</p>

              <div className="mt-4 pt-3 border-t border-indigo-500/10 text-[11px] font-mono text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Heartbeat:</span>
                  <span className="text-slate-200">{agent.checkIntervalMs / 1000}s</span>
                </div>
                <div className="flex justify-between">
                  <span>Capability:</span>
                  <span className="text-indigo-300">Deterministic</span>
                </div>
              </div>
            </div>

            {/* Individual Agent Controls */}
            <div className="mt-5 pt-3 border-t border-indigo-500/10 flex items-center justify-between gap-1.5">
              {agent.status === 'active' ? (
                <button
                  onClick={() => handleAction(agent.role, 'pause')}
                  className="flex-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-amber-400 text-[11px] font-semibold flex items-center justify-center gap-1 transition"
                  title="Pause Agent"
                >
                  <Pause className="w-3 h-3" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  onClick={() => handleAction(agent.role, 'resume')}
                  className="flex-1 py-1.5 px-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 text-[11px] font-semibold flex items-center justify-center gap-1 transition"
                  title="Resume Agent"
                >
                  <Play className="w-3 h-3" />
                  <span>Resume</span>
                </button>
              )}

              <button
                onClick={() => handleAction(agent.role, 'trigger_task', 'TICK_CYCLE')}
                className="py-1.5 px-2.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/60 text-cyan-300 text-[11px] font-semibold flex items-center justify-center gap-1 transition"
                title="Trigger Manual Cycle"
              >
                <Zap className="w-3 h-3" />
                <span>Trigger</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

