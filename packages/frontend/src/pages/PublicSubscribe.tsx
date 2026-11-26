import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Users, ShieldCheck, CheckCircle2, ArrowRight, Heart } from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const PublicSubscribe: React.FC = () => {
  const { creatorId } = useParams<{ creatorId: string }>();
  const [profile, setProfile] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [tier, setTier] = useState<'free' | 'supporter' | 'patron'>('free');
  const [consentGiven, setConsentGiven] = useState(false);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const res = await api.get(`/audience/profile/${creatorId}`);
        setProfile(res.data);
      } catch (err) {
        console.warn('Failed to load profile:', err);
      } finally {
        setLoading(false);
      }
    }
    if (creatorId) fetchProfile();
  }, [creatorId]);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentGiven) {
      alert('You must provide independent consent to subscribe to this creator.');
      return;
    }

    try {
      await api.post('/audience/subscribe', {
        creatorId,
        subscriberEmail: email,
        tier,
        consentProof: `consent_${Date.now()}_${email}`
      });
      setSuccess(true);
    } catch (err: any) {
      alert(err.message || 'Subscription failed');
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-[#0a0d1a] flex items-center justify-center text-slate-400 text-xs">Loading creator profile...</div>;
  }

  return (
    <div className="min-h-screen bg-[#0a0d1a] flex flex-col items-center justify-center p-6 text-slate-100">
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-indigo-500/20 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-500 to-cyan-400 flex items-center justify-center text-2xl font-black text-white shadow-neon mx-auto mb-3">
            {profile?.displayName ? profile.displayName.slice(0, 2).toUpperCase() : 'CV'}
          </div>
          <h2 className="text-xl font-bold text-white">{profile?.displayName || creatorId}</h2>
          <p className="text-xs text-cyan-400 font-mono mt-0.5">{profile?.did || creatorId}</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <Badge variant="cyan">{profile?.subscriberCount || 0} Sovereign Subscribers</Badge>
          </div>
        </div>

        {success ? (
          <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h3 className="text-base font-bold text-white">Subscribed Successfully!</h3>
            <p className="text-xs text-slate-400">
              Your connection is anchored as a portable consensual record independent of third-party platforms.
            </p>
            <Link to="/" className="inline-block mt-4 text-xs font-semibold text-indigo-400 hover:underline">
              Explore CreatorVault 2.0
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Your Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="subscriber@domain.com"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Subscription Tier</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
              >
                <option value="free">Free Community Member</option>
                <option value="supporter">Supporter Tier</option>
                <option value="patron">Archival Patron Tier</option>
              </select>
            </div>

            <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-500/15 flex items-start gap-2 text-slate-300">
              <input
                type="checkbox"
                required
                id="consent"
                checked={consentGiven}
                onChange={(e) => setConsentGiven(e.target.checked)}
                className="mt-0.5 rounded border-indigo-950 bg-slate-900 text-indigo-600 focus:ring-0"
              />
              <label htmlFor="consent" className="text-[11px] leading-tight cursor-pointer">
                I voluntarily consent to connect with this creator and understand my connection record is portable and revokable at any time.
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold text-xs shadow-neon flex items-center justify-center gap-2 hover:opacity-95 transition"
            >
              <Heart className="w-4 h-4 text-rose-400" />
              <span>Subscribe Voluntarily</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

