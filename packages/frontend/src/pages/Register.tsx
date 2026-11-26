import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, ArrowRight, Wallet, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';

export const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const { signChallengeAndLogin, isConnecting } = useWallet();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register({ email, username, password, displayName });
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleWeb3Register = async () => {
    setError(null);
    try {
      await signChallengeAndLogin();
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Web3 authentication failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0d1a] flex items-center justify-center p-6 relative">
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-indigo-500/20 shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-400 flex items-center justify-center font-black text-white text-2xl shadow-neon mx-auto mb-4">
            CV
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Create Creator Account</h2>
          <p className="text-xs text-slate-400 mt-1">Claim your decentralized identity & content vault</p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-3 text-rose-400 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{typeof error === 'string' ? error : JSON.stringify(error)}</span>
          </div>
        )}

        {/* Web3 SIWE Button */}
        <button
          type="button"
          onClick={handleWeb3Register}
          disabled={isConnecting}
          className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-900/40 to-indigo-900/40 hover:from-purple-900/60 hover:to-indigo-900/60 border border-purple-500/30 text-white font-semibold text-xs flex items-center justify-center gap-2 mb-6 transition"
        >
          <Wallet className="w-4 h-4 text-cyan-400" />
          <span>{isConnecting ? 'Signing SIWE Challenge...' : 'Continue With Web3 Wallet'}</span>
        </button>

        <div className="relative flex items-center justify-center mb-6">
          <div className="border-t border-slate-800 w-full" />
          <span className="bg-[#121829] px-3 text-[11px] text-slate-500 font-mono uppercase absolute">or email</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
              placeholder="Alice Creator"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs font-mono transition"
              placeholder="alice_creator"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
              placeholder="alice@creatorvault.app"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">Password (min 8 chars)</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-indigo-950 focus:border-indigo-500 focus:outline-none text-white text-xs transition"
              placeholder="••••••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold text-xs shadow-neon flex items-center justify-center gap-2 transition"
          >
            <span>{loading ? 'Creating Identity...' : 'Initialize Creator Identity'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-indigo-400 hover:underline font-semibold">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

