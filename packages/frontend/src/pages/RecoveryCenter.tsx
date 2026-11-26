import React, { useEffect, useState } from 'react';
import {
  RefreshCw,
  ShieldCheck,
  Users,
  CheckCircle2,
  AlertTriangle,
  FolderLock,
  Download,
  Activity
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';

export const RecoveryCenter: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New plan form
  const [planName, setPlanName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [shardCount, setShardCount] = useState(5);
  const [requiredShards, setRequiredShards] = useState(3);

  const fetchPlans = async () => {
    try {
      const res = await api.get('/recovery/plans');
      setPlans(res.data || []);
    } catch (err) {
      console.warn('Failed to load recovery plans:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlans();
  }, []);

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/recovery/plans', {
        planName,
        trustedContacts: [guardianEmail],
        shardCount: Number(shardCount),
        requiredShards: Number(requiredShards)
      });
      setIsModalOpen(false);
      setPlanName('');
      setGuardianEmail('');
      await fetchPlans();
    } catch (err: any) {
      alert(err.message || 'Failed to create plan');
    }
  };

  const handleAutonomousRestore = async () => {
    if (!window.confirm('Initiate autonomous disaster recovery? The Recovery Agent will reconstruct and verify all encrypted files from independent IPFS replicas.')) {
      return;
    }
    setRestoring(true);
    setRestoreResult(null);
    try {
      const res = await api.post('/recovery/restore');
      setRestoreResult(res.data.result);
    } catch (err: any) {
      alert(err.message || 'Disaster recovery failed');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Disaster Recovery Center
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Autonomous Content Reconstruction & Multi-Shard Key Recovery
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleAutonomousRestore}
            disabled={restoring}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold shadow-neon transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${restoring ? 'animate-spin' : ''}`} />
            <span>{restoring ? 'Restoring from Replicas...' : 'Run Autonomous Restoration'}</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-200 text-xs font-semibold transition"
          >
            <span>Configure Policy</span>
          </button>
        </div>
      </div>

      {restoreResult && (
        <div className="p-5 rounded-2xl glass-card border border-emerald-500/30">
          <div className="flex items-center gap-3 text-emerald-400 font-bold text-sm mb-3">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Autonomous Disaster Recovery Completed: {restoreResult.totalRestored} Items Verified & Restored</span>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto font-mono text-xs text-slate-300">
            {restoreResult.items?.map((item: any) => (
              <div key={item.contentId} className="flex justify-between py-1 border-b border-indigo-950/60">
                <span className="truncate max-w-xs">{item.title}</span>
                <span className="text-cyan-400">{item.verified ? 'Verified OK' : 'Failed'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recovery Plans */}
      <Card title="Active Shard Recovery Policies">
        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Loading recovery policies...</p>
        ) : plans.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs text-slate-400">No custom recovery policies configured yet.</p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-3 px-3 py-1.5 rounded-xl bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold"
            >
              Set Up Recovery Guardians
            </button>
          </div>
        ) : (
          <div className="divide-y divide-indigo-950/60">
            {plans.map((p) => (
              <div key={p._id} className="py-4 flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{p.planName}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Guardians: {p.trustedContacts?.join(', ')} | Threshold: {p.requiredShards} of {p.shardCount} Shards
                  </p>
                </div>
                <Badge variant="success">{p.status}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Disaster Recovery Policy"
      >
        <form onSubmit={handleCreatePlan} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Plan Name</label>
            <input
              type="text"
              required
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              placeholder="e.g. Master Vault Disaster Recovery"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Trusted Guardian Email</label>
            <input
              type="email"
              required
              value={guardianEmail}
              onChange={(e) => setGuardianEmail(e.target.value)}
              placeholder="guardian@trusted.xyz"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Total Shards</label>
              <input
                type="number"
                min={2}
                max={10}
                value={shardCount}
                onChange={(e) => setShardCount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Required Threshold</label>
              <input
                type="number"
                min={2}
                max={shardCount}
                value={requiredShards}
                onChange={(e) => setRequiredShards(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-white focus:outline-none"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition shadow-neon"
          >
            Save Policy
          </button>
        </form>
      </Modal>
    </div>
  );
};

