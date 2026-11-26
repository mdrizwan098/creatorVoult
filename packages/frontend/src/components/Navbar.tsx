import React from 'react';
import { Link } from 'react-router-dom';
import { Upload, Bell, Wallet as WalletIcon, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWallet } from '../context/WalletContext';
import { useSocket } from '../context/SocketContext';
import { Badge } from './Badge';

export const Navbar: React.FC = () => {
  const { user } = useAuth();
  const { address, isConnected, connectWallet } = useWallet();
  const { isConnected: socketConnected } = useSocket();

  return (
    <header className="h-16 border-b border-indigo-950 bg-[#0a0d1a]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left status indicators */}
      <div className="flex items-center gap-4">
        <Badge variant={socketConnected ? 'cyan' : 'warning'}>
          {socketConnected ? 'Real-Time Sync Active' : 'Connecting Sync...'}
        </Badge>
        <span className="hidden sm:inline-block text-xs font-mono text-slate-500">
          Network: EVM Testnet / Local Node
        </span>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-3">
        {/* Quick Upload Button */}
        <Link
          to="/upload"
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-90 text-white text-xs font-semibold shadow-neon transition"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Upload Content</span>
        </Link>

        {/* Web3 Wallet status */}
        {isConnected && address ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-950/60 border border-indigo-500/30 text-xs font-mono text-cyan-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>{address.slice(0, 6)}...{address.slice(-4)}</span>
          </div>
        ) : (
          <button
            onClick={connectWallet}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-900/40 hover:bg-indigo-900/70 border border-indigo-500/20 text-xs font-medium text-slate-200 transition"
          >
            <WalletIcon className="w-3.5 h-3.5 text-indigo-400" />
            <span>Connect Wallet</span>
          </button>
        )}

        {/* Notifications Icon */}
        <Link
          to="/notifications"
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition relative"
          title="Notifications"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
        </Link>

        {/* User Avatar */}
        <Link to="/profile" className="flex items-center gap-2 pl-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center font-bold text-xs text-white uppercase shadow-md">
            {user?.displayName ? user.displayName.slice(0, 2) : 'CV'}
          </div>
        </Link>
      </div>
    </header>
  );
};

