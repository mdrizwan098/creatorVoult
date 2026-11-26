import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderLock,
  HardDrive,
  Bot,
  ShieldCheck,
  UploadCloud,
  Share2,
  RefreshCw,
  Terminal,
  Activity,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { events, backupProgress } = useSocket();
  const [stats, setStats] = useState({
    contentCount: 0,
    verifiedCount: 0,
    activeAgents: 8,
    storageProviders: 3,
    subscribersCount: 0,
  });
  const [recentItems, setRecentItems] = useState<any[]>([]);
  const [agents, setAgents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [contentRes, agentsRes, subsRes] = await Promise.all([
        api.get('/content/list?limit=5'),
        api.get('/agents/status'),
        api.get('/audience/subscribers')
      ]);

      const items = contentRes.data.items || [];
      const verified = items.filter((i: any) => i.status === 'verified').length;

      setRecentItems(items);
      setAgents(agentsRes.data.agents || []);
      setStats({
        contentCount: contentRes.data.total || items.length,
        verifiedCount: verified,
        activeAgents: (agentsRes.data.agents || []).filter((a: any) => a.status === 'active').length,
        storageProviders: 3,
        subscribersCount: (subsRes.data || []).length
      });
    } catch (err) {
      console.warn('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const activeBackupJobs = Object.values(backupProgress).filter(
    (j: any) => j.status === 'running' || j.progress < 100
  );

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome & Creator Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Creator Dashboard
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Autonomous Content Preservation & Identity Status
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/upload"
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 hover:opacity-95 text-white font-semibold text-xs shadow-neon transition"
          >
            <UploadCloud className="w-4 h-4" />
            <span>Upload Content</span>
          </Link>
          <button
            onClick={fetchDashboardData}
            className="p-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-300 hover:text-white transition"
            title="Refresh Metrics"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Backup Progress Bar (Reactive Socket Updates) */}
      {activeBackupJobs.length > 0 && (
        <div className="p-4 rounded-2xl glass-card border border-cyan-500/30 glow-cyan">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300">
              <Activity className="w-4 h-4 animate-spin text-cyan-400" />
              <span>Autonomous In-Flight Backup Active ({activeBackupJobs[0].step})</span>
            </div>
            <span className="text-xs font-mono text-cyan-400 font-bold">
              {activeBackupJobs[0].progress}%
            </span>
          </div>
          <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-cyan-500/20">
            <div
              className="bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400 h-full rounded-full transition-all duration-300"
              style={{ width: `${activeBackupJobs[0].progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover:border-indigo-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Content Preserved</span>
            <FolderLock className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-3">{stats.contentCount}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="cyan">{stats.verifiedCount} Cryptographically Verified</Badge>
          </div>
        </Card>

        <Card className="hover:border-purple-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Autonomous Agents</span>
            <Bot className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-3">
            {stats.activeAgents} / 8
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="purple">Sentinels Running</Badge>
          </div>
        </Card>

        <Card className="hover:border-cyan-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Storage Providers</span>
            <HardDrive className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-3">{stats.storageProviders}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="cyan">Multi-Node IPFS + Filecoin</Badge>
          </div>
        </Card>

        <Card className="hover:border-emerald-500/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Portable Audience</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold font-mono text-white mt-3">{stats.subscribersCount}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="success">Verified Consent Records</Badge>
          </div>
        </Card>
      </div>

      {/* Main Grid: Recent Content & Autonomous Agent Network */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent Content Vault Items (2 Cols) */}
        <div className="lg:col-span-2">
          <Card
            title="Preserved Content Vault"
            subtitle="Encrypted content with verified IPFS CIDs & blockchain proofs"
            action={
              <Link to="/vault" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                View All <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            {loading ? (
              <p className="text-xs text-slate-400 py-6 text-center">Loading vault contents...</p>
            ) : recentItems.length === 0 ? (
              <div className="text-center py-10">
                <FolderLock className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-sm text-slate-300 font-medium">Vault Empty</p>
                <p className="text-xs text-slate-500 mt-1">Upload files or connect social channels to begin backup.</p>
                <Link
                  to="/upload"
                  className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-semibold hover:bg-indigo-600/50 transition"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload Now</span>
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-indigo-950/60">
                {recentItems.map((item) => (
                  <div key={item._id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] font-mono text-slate-400 uppercase">{item.contentType}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-[11px] font-mono text-cyan-400 truncate max-w-[150px]">
                          CID: {item.primaryCid ? `${item.primaryCid.slice(0, 8)}...` : 'Generating...'}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-3">
                      <Badge
                        variant={
                          item.status === 'verified'
                            ? 'success'
                            : item.status === 'backed_up'
                            ? 'cyan'
                            : 'warning'
                        }
                      >
                        {item.status}
                      </Badge>
                      <Link
                        to={`/vault`}
                        className="text-xs text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Autonomous Agents Status (1 Col) */}
        <div>
          <Card
            title="Agent Sentinels"
            subtitle="Autonomous execution network"
            action={
              <Link to="/agents" className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                Manage <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            }
          >
            <div className="space-y-3">
              {agents.slice(0, 5).map((agent) => (
                <div
                  key={agent.role}
                  className="p-3 rounded-xl bg-slate-900/50 border border-indigo-950 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-200">{agent.name}</p>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">{agent.role}</p>
                  </div>
                  <Badge variant={agent.status === 'active' ? 'success' : 'warning'}>
                    {agent.status}
                  </Badge>
                </div>
              ))}
            </div>

            <Link
              to="/logs"
              className="mt-4 w-full py-2 px-3 rounded-xl bg-indigo-950/40 hover:bg-indigo-950/80 border border-indigo-500/20 text-xs font-medium text-indigo-300 flex items-center justify-center gap-2 transition"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Open Live Agent Logs</span>
            </Link>
          </Card>
        </div>
      </div>

      {/* Real-time Centralized Event Stream */}
      <Card
        title="Live Ecosystem Event Stream"
        subtitle="Real-time cryptographic audit trail streamed via WebSockets"
      >
        {events.length === 0 ? (
          <p className="text-xs text-slate-500 py-4 font-mono">Listening for ecosystem events...</p>
        ) : (
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1 font-mono text-xs">
            {events.slice(0, 10).map((ev, i) => (
              <div
                key={i}
                className="p-2.5 rounded-xl bg-slate-900/70 border border-indigo-950/80 flex items-center justify-between text-slate-300"
              >
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
                  <span className="font-bold text-indigo-300">{ev.type}</span>
                  <span className="text-[11px] text-slate-400 truncate max-w-sm">
                    {ev.data ? JSON.stringify(ev.data).slice(0, 60) : ''}
                  </span>
                </div>
                <span className="text-[10px] text-slate-500 shrink-0">
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

