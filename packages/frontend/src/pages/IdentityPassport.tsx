import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Key,
  Copy,
  Check,
  ExternalLink,
  Download,
  RefreshCw,
  QrCode,
  AlertCircle
} from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const IdentityPassport: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [identityData, setIdentityData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [creatingDid, setCreatingDid] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchIdentity = async () => {
    try {
      const res = await api.get('/auth/me');
      setIdentityData(res.data);
    } catch (err) {
      console.warn('Failed to load identity:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIdentity();
  }, []);

  const copyToClipboard = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleCreateDid = async () => {
    setCreatingDid(true);
    setSuccessMsg(null);
    try {
      const res = await api.post('/auth/did/create', {});
      setSuccessMsg('W3C Decentralized Identity successfully anchored to blockchain registry!');
      await fetchIdentity();
      if (res.data.didDocument?.id) {
        updateUser({ did: res.data.didDocument.id });
      }
    } catch (err: any) {
      alert(err.message || 'DID creation failed');
    } finally {
      setCreatingDid(false);
    }
  };

  const exportIdentityJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(identityData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `creatorvault_identity_${user?.creatorId}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Identity Passport
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            W3C Verifiable Credentials & Cryptographic Creator DID
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={exportIdentityJson}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-indigo-950 hover:border-indigo-500/30 text-slate-200 text-xs font-semibold transition"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export Identity Record</span>
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Passport Card */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card title="Decentralized Identifier (DID) Passport">
            <div className="space-y-4">
              {/* Creator ID */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-indigo-950">
                <span className="text-[11px] text-slate-400 font-medium">Canonical Creator ID</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-sm text-indigo-300 font-bold">{user?.creatorId}</span>
                  <button
                    onClick={() => copyToClipboard(user?.creatorId || '', 'creatorId')}
                    className="p-1 text-slate-400 hover:text-white"
                  >
                    {copiedField === 'creatorId' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* W3C DID */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-indigo-950">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-medium">W3C Decentralized Identifier</span>
                  {user?.did ? (
                    <Badge variant="cyan">Cryptographically Verified</Badge>
                  ) : (
                    <Badge variant="warning">DID Pending Creation</Badge>
                  )}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-xs text-cyan-300 break-all">
                    {user?.did || 'No DID document anchored yet.'}
                  </span>
                  {user?.did && (
                    <button
                      onClick={() => copyToClipboard(user.did || '', 'did')}
                      className="p-1 text-slate-400 hover:text-white ml-2 shrink-0"
                    >
                      {copiedField === 'did' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>

              {/* Linked Wallet */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-indigo-950">
                <span className="text-[11px] text-slate-400 font-medium">Controlling Web3 Wallet Address</span>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-xs text-slate-200">
                    {identityData?.wallet?.address || 'No wallet linked yet'}
                  </span>
                  {identityData?.wallet?.address && (
                    <button
                      onClick={() => copyToClipboard(identityData.wallet.address, 'wallet')}
                      className="p-1 text-slate-400 hover:text-white"
                    >
                      {copiedField === 'wallet' ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-6 flex items-center gap-3">
              {!user?.did && (
                <button
                  onClick={handleCreateDid}
                  disabled={creatingDid}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold text-xs shadow-neon transition"
                >
                  {creatingDid ? 'Registering On-Chain Commitment...' : 'Anchor W3C DID to Testnet'}
                </button>
              )}
            </div>
          </Card>
        </div>

        {/* Verification Status Card */}
        <div>
          <Card title="Cryptographic Attestation">
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold">Self-Sovereign Identity</p>
                  <p className="text-[11px] text-emerald-500/80 mt-0.5">ECDSA Secp256k1 signature validation</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/50 border border-indigo-950 space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-indigo-950/60">
                  <span className="text-slate-400">Key Type:</span>
                  <span className="font-mono text-slate-200">Secp256k1 (EVM)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-indigo-950/60">
                  <span className="text-slate-400">Registry Contract:</span>
                  <span className="font-mono text-cyan-400 text-[10px]">CreatorIdentityRegistry</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400">Network:</span>
                  <span className="font-mono text-slate-200">Hardhat Local / Sepolia</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

