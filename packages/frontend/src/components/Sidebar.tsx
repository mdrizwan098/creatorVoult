import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ShieldCheck,
  Wallet,
  FolderLock,
  UploadCloud,
  Share2,
  Bot,
  Terminal,
  History,
  HardDrive,
  RefreshCw,
  Users,
  Vote,
  Bell,
  Lock,
  Settings,
  LogOut,
  Radio
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { isConnected } = useSocket();

  const navigation = [
    { name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
    { name: 'Identity Passport', to: '/identity', icon: ShieldCheck },
    { name: 'Wallet Center', to: '/wallets', icon: Wallet },
    { name: 'Content Vault', to: '/vault', icon: FolderLock },
    { name: 'Upload Center', to: '/upload', icon: UploadCloud },
    { name: 'Social Connect', to: '/social', icon: Share2 },
    { name: 'Agent Center', to: '/agents', icon: Bot },
    { name: 'Live Agent Logs', to: '/logs', icon: Terminal },
    { name: 'Backup History', to: '/backups', icon: History },
    { name: 'Storage Network', to: '/storage', icon: HardDrive },
    { name: 'Recovery Center', to: '/recovery', icon: RefreshCw },
    { name: 'Audience Network', to: '/audience', icon: Users },
    { name: 'Governance', to: '/governance', icon: Vote },
    { name: 'Notifications', to: '/notifications', icon: Bell },
    { name: 'Security & Audit', to: '/security', icon: Lock },
    { name: 'Profile Settings', to: '/profile', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-[#0d1224] border-r border-indigo-950 flex flex-col justify-between shrink-0 h-screen sticky top-0 overflow-y-auto">
      <div>
        {/* Brand */}
        <div className="p-6 border-b border-indigo-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-cyan-400 flex items-center justify-center font-black text-white text-lg shadow-neon">
              CV
            </div>
            <div>
              <h1 className="font-extrabold text-base tracking-tight text-white leading-tight">CreatorVault</h1>
              <span className="text-[10px] text-cyan-400 font-mono tracking-wider font-semibold">2.0 AUTONOMOUS</span>
            </div>
          </div>
          <div className="flex items-center" title={isConnected ? 'Live WebSocket Connected' : 'Disconnected'}>
            <Radio className={`w-4 h-4 ${isConnected ? 'text-emerald-400 animate-pulse' : 'text-slate-600'}`} />
          </div>
        </div>

        {/* Creator Identity summary */}
        {user && (
          <div className="px-4 py-3 mx-3 my-3 rounded-xl bg-indigo-950/40 border border-indigo-500/20">
            <p className="text-[11px] text-slate-400 font-mono">Creator ID</p>
            <p className="text-xs font-semibold text-indigo-300 truncate" title={user.creatorId}>
              {user.creatorId}
            </p>
            {user.did && (
              <p className="text-[10px] text-cyan-400 font-mono truncate mt-0.5" title={user.did}>
                {user.did.slice(0, 16)}...
              </p>
            )}
          </div>
        )}

        {/* Navigation list */}
        <nav className="px-3 py-2 space-y-1">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-neon'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/40'
                }`
              }
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer logout */}
      <div className="p-4 border-t border-indigo-950">
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
};

