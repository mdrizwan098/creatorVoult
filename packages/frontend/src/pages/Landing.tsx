import React from 'react';
import { Link } from 'react-router-dom';
import {
  Shield,
  Lock,
  Layers,
  Bot,
  HardDrive,
  Users,
  CheckCircle,
  ArrowRight,
  Sparkles,
  Database,
  Radio
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';

export const Landing: React.FC = () => {
  const { signChallengeAndLogin, isConnecting } = useWallet();

  return (
    <div className="min-h-screen bg-[#0a0d1a] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation */}
      <header className="border-b border-indigo-950/60 bg-[#0a0d1a]/80 backdrop-blur-md px-8 py-5 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-400 flex items-center justify-center font-black text-white text-xl shadow-neon">
            CV
          </div>
          <div>
            <h1 className="font-extrabold text-lg tracking-tight text-white">CreatorVault</h1>
            <span className="text-[10px] text-cyan-400 font-mono tracking-widest uppercase">Decentralized 2.0</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/login"
            className="text-sm font-medium text-slate-300 hover:text-white px-4 py-2 rounded-xl transition"
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className="text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 px-5 py-2.5 rounded-xl shadow-neon transition"
          >
            Launch Vault
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative px-6 pt-20 pb-28 max-w-6xl mx-auto text-center flex flex-col items-center">
        {/* Glow backdrop */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-gradient-to-tr from-indigo-600/20 via-purple-600/20 to-cyan-400/20 blur-[120px] pointer-events-none rounded-full" />

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-950/80 border border-indigo-500/30 text-xs font-medium text-cyan-300 mb-8 shadow-glass">
          <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
          <span>Real-time Autonomous Decentralized Ecosystem</span>
        </div>

        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight text-white max-w-4xl leading-[1.1]">
          Your Identity. Your Content.{' '}
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Your Freedom.
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-300 max-w-2xl font-normal leading-relaxed">
          The sovereign content preservation and decentralized identity protocol for modern creators.
          Zero platform lock-in, client-side AES-256 encryption, autonomous agent sentinels, and multi-provider IPFS persistence.
        </p>

        {/* Call to action buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
          <Link
            to="/register"
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 hover:opacity-95 text-white font-bold text-base shadow-neon flex items-center justify-center gap-2 transition transform hover:-translate-y-0.5"
          >
            <span>Create Sovereign Identity</span>
            <ArrowRight className="w-5 h-5" />
          </Link>

          <button
            onClick={signChallengeAndLogin}
            disabled={isConnecting}
            className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-[#121829] hover:bg-[#182038] border border-indigo-500/30 text-slate-200 font-bold text-base flex items-center justify-center gap-2 transition"
          >
            <span>{isConnecting ? 'Verifying Challenge...' : 'Connect With Web3 (SIWE)'}</span>
          </button>
        </div>

        {/* Live Network Indicators */}
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-4xl">
          {[
            { label: 'Autonomous Agents', val: '8 Active', icon: Bot, color: 'text-indigo-400' },
            { label: 'Decentralized Storage', val: 'IPFS + Filecoin', icon: HardDrive, color: 'text-cyan-400' },
            { label: 'Encryption Standard', val: 'AES-256-GCM', icon: Lock, color: 'text-purple-400' },
            { label: 'Identity Protocol', val: 'W3C DID + SIWE', icon: Shield, color: 'text-emerald-400' },
          ].map((stat, i) => (
            <div key={i} className="glass-card rounded-2xl p-4 text-left border border-indigo-500/10">
              <stat.icon className={`w-5 h-5 ${stat.color} mb-2`} />
              <p className="text-lg font-bold text-white font-mono">{stat.val}</p>
              <p className="text-xs text-slate-400 mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture Feature Matrix */}
      <section className="px-6 py-20 border-t border-indigo-950/80 bg-[#0d1224]/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-white">Engineered for Absolute Independence</h2>
            <p className="mt-3 text-slate-400 max-w-xl mx-auto text-sm">
              No single corporate provider holds power over your creations. Built on cryptographic commitments and multi-agent coordination.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass-card rounded-2xl p-7 border border-indigo-500/15">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-5">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Zero-Knowledge Vault</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Files are encrypted in your browser using the Web Crypto API prior to transmission. Public storage providers never see unencrypted data.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-7 border border-indigo-500/15">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-5">
                <Bot className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">8 Sentinel AI Agents</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Autonomous background daemons detect new posts, handle replication across IPFS nodes, recalculate SHA-256 integrity checksums, and quarantine faults.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-7 border border-indigo-500/15">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-5">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Portable Audience & Proof</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Export subscribers as cryptographically signed portable records. Register immutable content manifest proofs on EVM testnets.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-indigo-950 px-8 py-8 text-center text-xs text-slate-500">
        <p>© 2026 CreatorVault 2.0 Protocol. Decentralized, autonomous, and open-source under Apache-2.0.</p>
      </footer>
    </div>
  );
};

