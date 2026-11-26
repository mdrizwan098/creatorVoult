import React, { useEffect, useState } from 'react';
import {
  Users,
  Download,
  Share2,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Copy,
  Check
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const AudienceNetwork: React.FC = () => {
  const { user } = useAuth();
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);

  const fetchSubscribers = async () => {
    try {
      const res = await api.get('/audience/subscribers');
      setSubscribers(res.data || []);
    } catch (err) {
      console.warn('Failed to fetch subscribers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const handleExportAudience = async () => {
    try {
      const res = await api.get('/audience/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `creatorvault_audience_${user?.creatorId}.json`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err: any) {
      alert(err.message || 'Export failed');
    }
  };

  const handleRevoke = async (id: string) => {
    if (!window.confirm('Revoke this subscriber connection?')) return;
    try {
      await api.post(`/audience/revoke/${id}`);
      fetchSubscribers();
    } catch (err: any) {
      alert(err.message || 'Revocation failed');
    }
  };

  const copyPublicLink = () => {
    const url = `${window.location.origin}/subscribe/${user?.creatorId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Audience Network & Portability
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Voluntary Consensual Relationships & Independent Data Portability
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={copyPublicLink}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-cyan-300 text-xs font-semibold transition"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Link Copied!' : 'Public Subscribe Link'}</span>
          </button>

          <button
            onClick={handleExportAudience}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white text-xs font-semibold shadow-neon transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Audience JSON</span>
          </button>
        </div>
      </div>

      <Card
        title={`Verified Subscribers (${subscribers.length})`}
        subtitle="Cryptographically authorized connections independent of third-party platforms"
      >
        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Loading portable connections...</p>
        ) : subscribers.length === 0 ? (
          <div className="text-center py-10">
            <Users className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-white">No Subscribers Yet</p>
            <p className="text-xs text-slate-400 mt-1">Share your public link to start building your sovereign audience.</p>
          </div>
        ) : (
          <div className="divide-y divide-indigo-950/60 font-mono text-xs">
            {subscribers.map((sub) => (
              <div key={sub._id} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-white">{sub.subscriberEmail || sub.subscriberWallet}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Tier: <span className="text-indigo-400 font-bold uppercase">{sub.tier}</span> | Subscribed: {new Date(sub.subscribedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="success">Consent Verified</Badge>
                  <button
                    onClick={() => handleRevoke(sub._id)}
                    className="p-1 rounded text-slate-400 hover:text-rose-400 transition"
                    title="Revoke Connection"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};

