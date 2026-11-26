import React, { useEffect, useState } from 'react';
import {
  HardDrive,
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Zap,
  Layers,
  ArrowRight
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const StorageNetwork: React.FC = () => {
  const [providers, setProviders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [drillMsg, setDrillMsg] = useState<string | null>(null);

  const fetchProviders = async () => {
    try {
      const res = await api.get('/storage/providers');
      setProviders(res.data || []);
    } catch (err) {
      console.warn('Failed to load storage providers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProviders();
  }, []);

  const handleSimulateFailure = async (providerId: string, currentAvailable: boolean) => {
    try {
      const res = await api.post('/storage/simulate-failure', {
        providerId,
        offline: currentAvailable
      });
      setDrillMsg(res.data.message);
      await fetchProviders();
    } catch (err: any) {
      alert(err.message || 'Failure simulation drill failed');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Decentralized Storage Network
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Independent IPFS, Filecoin, and Pinning Multi-Provider Mesh
          </p>
        </div>
        <button
          onClick={fetchProviders}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-300 text-xs font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Check Network Health</span>
        </button>
      </div>

      {drillMsg && (
        <div className="p-4 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs flex items-center gap-2">
          <Activity className="w-4 h-4 shrink-0 text-cyan-400" />
          <span>{drillMsg}</span>
        </div>
      )}

      {/* Storage Providers Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        {providers.map((p) => (
          <div
            key={p.id}
            className="glass-card rounded-2xl p-6 border border-indigo-500/15 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-cyan-400">
                  <HardDrive className="w-5 h-5" />
                </div>
                <Badge variant={p.available ? 'success' : 'error'}>
                  {p.status}
                </Badge>
              </div>

              <h3 className="text-base font-bold text-white">{p.name}</h3>
              <p className="text-[11px] font-mono text-slate-400 mt-1">Protocol: {p.type}</p>

              <div className="mt-5 pt-3 border-t border-indigo-500/10 space-y-2 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Latency:</span>
                  <span className="text-cyan-400">{p.latencyMs} ms</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Failover Redundancy:</span>
                  <span className="text-emerald-400">Replica Active</span>
                </div>
              </div>
            </div>

            {/* Provider Failure Drill Trigger */}
            <div className="mt-6 pt-4 border-t border-indigo-500/10">
              <button
                onClick={() => handleSimulateFailure(p.id, p.available)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                  p.available
                    ? 'bg-slate-900 hover:bg-rose-500/20 text-rose-400 border border-indigo-950'
                    : 'bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-400 border border-emerald-500/30'
                }`}
              >
                <span>{p.available ? 'Simulate Provider Outage' : 'Restore Storage Provider'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Failover Protocol Explanation */}
      <Card title="Autonomous Failover Guarantee">
        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
          Content items are replicated across multiple independent storage endpoints with cryptographically matched SHA-256 multihashes.
          If any node becomes unavailable, the autonomous Monitoring Agent detects the fault and the Storage Agent automatically routes requests to alternate replicas without user intervention.
        </p>
      </Card>
    </div>
  );
};

