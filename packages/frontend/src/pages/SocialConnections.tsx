import React, { useEffect, useState } from 'react';
import {
  Share2,
  Instagram,
  Youtube,
  Facebook,
  Twitter,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Shield,
  Unlink
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const SocialConnections: React.FC = () => {
  const [connections, setConnections] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [syncingPlatform, setSyncingPlatform] = useState<string | null>(null);

  const fetchConnections = async () => {
    try {
      const res = await api.get('/social/connections');
      setConnections(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch connections:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, []);

  const handleConnect = async (platform: string) => {
    try {
      const res = await api.get(`/social/authorize/${platform}`);
      if (res.data.configured) {
        window.location.href = res.data.authUrl;
      } else {
        alert(
          `OAuth credentials for ${platform.toUpperCase()} are not yet configured in environment variables. Connection remains visibly in pending state as required by protocol.`
        );
      }
    } catch (err: any) {
      alert(err.message || 'Authorization initiation failed');
    }
  };

  const handleSync = async (platform: string) => {
    setSyncingPlatform(platform);
    setActionMsg(null);
    try {
      const res = await api.post(`/social/sync/${platform}`);
      setActionMsg(res.data.message || `Successfully synced ${platform}`);
      await fetchConnections();
    } catch (err: any) {
      alert(err.response?.data?.error || err.message || 'Sync failed');
    } finally {
      setSyncingPlatform(null);
    }
  };

  const handleDisconnect = async (platform: string) => {
    if (!window.confirm(`Disconnect ${platform}? Any existing backups will remain safe in your vault.`)) return;
    try {
      await api.post(`/social/disconnect/${platform}`);
      setActionMsg(`Disconnected ${platform} and revoked cached credentials.`);
      await fetchConnections();
    } catch (err: any) {
      alert(err.message || 'Disconnect failed');
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'instagram': return Instagram;
      case 'youtube': return Youtube;
      case 'facebook': return Facebook;
      case 'x': return Twitter;
      default: return Share2;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Social Media Connections
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authorized Content Synchronization Connectors & Encrypted OAuth Tokens
          </p>
        </div>
        <button
          onClick={fetchConnections}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-300 text-xs font-semibold transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Status</span>
        </button>
      </div>

      {actionMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Connectors Grid */}
      <div className="grid sm:grid-cols-2 gap-6">
        {connections.map((c) => {
          const Icon = getPlatformIcon(c.platform);
          const isConnected = c.status === 'connected';

          return (
            <div
              key={c.platform}
              className="glass-card rounded-2xl p-6 border border-indigo-500/15 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-cyan-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white capitalize">{c.platform}</h3>
                      <p className="text-[11px] font-mono text-slate-400">
                        {c.configured ? 'OAuth 2.0 Ready' : 'Pending Server Env Config'}
                      </p>
                    </div>
                  </div>
                  <Badge variant={isConnected ? 'success' : c.configured ? 'neutral' : 'warning'}>
                    {c.status}
                  </Badge>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/60 border border-indigo-950 space-y-2 text-xs font-mono">
                  <div className="flex justify-between text-slate-400">
                    <span>Account:</span>
                    <span className="text-slate-200">{c.username || 'Not Linked'}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Auto-Sync:</span>
                    <span className="text-slate-200">{c.syncEnabled ? 'Active' : 'Disabled'}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Last Sync:</span>
                    <span className="text-slate-200">
                      {c.lastSyncedAt ? new Date(c.lastSyncedAt).toLocaleDateString() : 'Never'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-indigo-500/10 flex items-center justify-between gap-3">
                {isConnected ? (
                  <>
                    <button
                      onClick={() => handleSync(c.platform)}
                      disabled={syncingPlatform === c.platform}
                      className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-xs flex items-center justify-center gap-2 hover:opacity-95 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingPlatform === c.platform ? 'animate-spin' : ''}`} />
                      <span>{syncingPlatform === c.platform ? 'Syncing...' : 'Sync Authorized Content'}</span>
                    </button>
                    <button
                      onClick={() => handleDisconnect(c.platform)}
                      className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition"
                      title="Disconnect"
                    >
                      <Unlink className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handleConnect(c.platform)}
                    className="w-full py-2.5 px-4 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/80 border border-indigo-500/30 text-white font-semibold text-xs flex items-center justify-center gap-2 transition"
                  >
                    <span>Connect {c.platform.toUpperCase()}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

