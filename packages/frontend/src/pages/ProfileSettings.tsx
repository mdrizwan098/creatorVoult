import React, { useState } from 'react';
import {
  User as UserIcon,
  CheckCircle2,
  Save,
  Shield,
  Key
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const ProfileSettings: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/profile', { displayName, avatarUrl });
      updateUser({ displayName: res.data.displayName });
      setSavedMsg('Profile settings saved successfully.');
      setTimeout(() => setSavedMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="pb-2 border-b border-indigo-950/60">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Profile Settings
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Creator Identity Metadata & Preferences
        </p>
      </div>

      {savedMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      <Card title="Creator Details">
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Email (Non-Editable)</label>
            <input
              type="email"
              disabled
              value={user?.email || ''}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-indigo-950 text-slate-500 text-xs cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Creator ID</label>
            <input
              type="text"
              disabled
              value={user?.creatorId || ''}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/60 border border-indigo-950 text-indigo-400 font-mono text-xs cursor-not-allowed"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-xs shadow-neon flex items-center gap-2 hover:opacity-95 transition"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};

