import React, { useState } from 'react';
import {
  Wallet as WalletIcon,
  CheckCircle2,
  AlertCircle,
  Shield,
  KeyRound,
  ExternalLink,
  RefreshCw,
  LogOut
} from 'lucide-react';
import { useWallet } from '../context/WalletContext';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const WalletCenter: React.FC = () => {
  const { address, chainId, isConnected, isConnecting, connectWallet, disconnectWallet, signChallengeAndLogin } = useWallet();
  const { user } = useAuth();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSignChallenge = async () => {
    try {
      await signChallengeAndLogin();
      setStatusMsg('Wallet cryptographically verified and linked with creator identity!');
    } catch (err: any) {
      alert(err.message || 'Signature verification failed');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="pb-2 border-b border-indigo-950/60">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Wallet Center
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Cryptographic Wallet Connections, SIWE Verification, & Key Management
        </p>
      </div>

      {statusMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Connected Primary Wallet">
            {isConnected && address ? (
              <div className="space-y-5">
                <div className="p-5 rounded-2xl bg-indigo-950/40 border border-indigo-500/30">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-400">Account Address</span>
                    <Badge variant="success">EIP-4361 Connected</Badge>
                  </div>
                  <p className="font-mono text-base font-bold text-cyan-300 break-all">{address}</p>

                  <div className="mt-4 pt-4 border-t border-indigo-500/10 flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>Chain ID: {chainId || 31337} (EVM)</span>
                    <span>Type: Injected Web3 Provider</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSignChallenge}
                    disabled={isConnecting}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white font-semibold text-xs shadow-neon transition"
                  >
                    {isConnecting ? 'Signing...' : 'Re-verify SIWE Challenge'}
                  </button>

                  <button
                    onClick={disconnectWallet}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-indigo-950 hover:bg-rose-500/10 hover:text-rose-400 text-slate-300 font-semibold text-xs transition"
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-10">
                <WalletIcon className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                <p className="text-base font-semibold text-white">No Wallet Connected</p>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  Connect MetaMask, Coinbase, or any EVM-compatible wallet to sign cryptographic challenges.
                </p>
                <button
                  onClick={connectWallet}
                  disabled={isConnecting}
                  className="mt-5 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white font-bold text-xs shadow-neon transition"
                >
                  {isConnecting ? 'Connecting...' : 'Connect Wallet'}
                </button>
              </div>
            )}
          </Card>
        </div>

        {/* Security Notice */}
        <div>
          <Card title="Non-Custodial Security">
            <div className="space-y-4 text-xs leading-relaxed text-slate-300">
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-start gap-2 text-indigo-300">
                <Shield className="w-4 h-4 shrink-0 mt-0.5" />
                <p>Private keys are never transmitted or stored on backend servers.</p>
              </div>
              <p>
                CreatorVault uses challenge nonces and EIP-4361 standards to prove address ownership through personal signatures.
              </p>
              <div className="p-3 rounded-xl bg-slate-900/60 border border-indigo-950 font-mono text-[11px] text-slate-400">
                Status: Zero Private Key Exposure Guarantee Active
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

