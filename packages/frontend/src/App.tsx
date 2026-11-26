import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WalletProvider } from './context/WalletContext';
import { SocketProvider } from './context/SocketContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';

// Pages
import { Landing } from './pages/Landing';
import { Register } from './pages/Register';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { IdentityPassport } from './pages/IdentityPassport';
import { WalletCenter } from './pages/WalletCenter';
import { ContentVault } from './pages/ContentVault';
import { UploadCenter } from './pages/UploadCenter';
import { SocialConnections } from './pages/SocialConnections';
import { AgentCenter } from './pages/AgentCenter';
import { LiveAgentLogs } from './pages/LiveAgentLogs';
import { BackupHistory } from './pages/BackupHistory';
import { StorageNetwork } from './pages/StorageNetwork';
import { RecoveryCenter } from './pages/RecoveryCenter';
import { AudienceNetwork } from './pages/AudienceNetwork';
import { Notifications } from './pages/Notifications';
import { SecuritySettings } from './pages/SecuritySettings';
import { Governance } from './pages/Governance';
import { ProfileSettings } from './pages/ProfileSettings';
import { PublicSubscribe } from './pages/PublicSubscribe';

// Protected Layout
const AppLayout: React.FC = () => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0a0d1a] flex items-center justify-center text-slate-400 text-xs font-mono">
        Loading Sovereign Vault Session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen bg-[#0a0d1a]">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WalletProvider>
          <SocketProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/subscribe/:creatorId" element={<PublicSubscribe />} />

              {/* Protected App Routes */}
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/identity" element={<IdentityPassport />} />
                <Route path="/wallets" element={<WalletCenter />} />
                <Route path="/vault" element={<ContentVault />} />
                <Route path="/upload" element={<UploadCenter />} />
                <Route path="/social" element={<SocialConnections />} />
                <Route path="/agents" element={<AgentCenter />} />
                <Route path="/logs" element={<LiveAgentLogs />} />
                <Route path="/backups" element={<BackupHistory />} />
                <Route path="/storage" element={<StorageNetwork />} />
                <Route path="/recovery" element={<RecoveryCenter />} />
                <Route path="/audience" element={<AudienceNetwork />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/security" element={<SecuritySettings />} />
                <Route path="/governance" element={<Governance />} />
                <Route path="/profile" element={<ProfileSettings />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </SocketProvider>
        </WalletProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

