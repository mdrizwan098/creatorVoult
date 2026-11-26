import React, { useEffect, useState } from 'react';
import {
  History,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  FolderLock,
  Layers,
  ArrowRight
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const BackupHistory: React.FC = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    try {
      const res = await api.get('/agents/tasks');
      setTasks(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Backup & Task History
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Complete Execution Pipeline Records, Idempotency Status, & Retries
          </p>
        </div>
        <button
          onClick={fetchTasks}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-300 text-xs font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh History</span>
        </button>
      </div>

      <Card title="Autonomous Execution Pipeline Runs">
        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Loading execution history...</p>
        ) : tasks.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">No tasks recorded yet.</p>
        ) : (
          <div className="divide-y divide-indigo-950/60">
            {tasks.map((task) => (
              <div key={task._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs font-mono">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-white text-sm">{task.taskType}</span>
                    <Badge variant={task.status === 'completed' ? 'success' : task.status === 'failed' ? 'error' : 'warning'}>
                      {task.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Agent: <span className="text-indigo-400 font-semibold">{task.agentRole}</span> | Attempts: {task.attempt} / {task.maxAttempts}
                  </p>
                  {task.error && (
                    <p className="text-[11px] text-rose-400 mt-1">Error: {task.error}</p>
                  )}
                </div>

                <div className="text-right sm:text-right text-slate-500 text-[11px] shrink-0">
                  <p>{new Date(task.createdAt).toLocaleString()}</p>
                  <p className="text-cyan-400/80 mt-0.5">Priority: {task.priority}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

