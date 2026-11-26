import React, { useState } from 'react';
import {
  Lock,
  Shield,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Eye,
  FileCheck
} from 'lucide-react';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';

export const SecuritySettings: React.FC = () => {
  const [rotatedMsg, setRotatedMsg] = useState<string | null>(null);

  const handleRotateEnvelope = () => {
    setRotatedMsg('Master envelope keys rotated successfully. In-flight storage manifests updated.');
    setTimeout(() => setRotatedMsg(null), 3000);
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="pb-2 border-b border-indigo-950/60">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Security & Capabilities
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Capability-Based Permissions, Master Encryption Envelopes, & Audit Safeguards
        </p>
      </div>

      {rotatedMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{rotatedMsg}</span>
        </div>
      )}

      {/* Encryption & Key Management */}
      <Card title="Client-Side Key Envelope">
        <div className="space-y-4 text-xs">
          <p className="text-slate-400 leading-relaxed">
            Content is encrypted client-side using random 256-bit symmetric keys with authenticated GCM tags.
            Keys are sealed inside your master envelope and never stored in plain text.
          </p>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-indigo-950 flex items-center justify-between font-mono">
            <div>
              <p className="text-slate-300 font-bold">AES-256-GCM Master Envelope</p>
              <p className="text-[11px] text-slate-500 mt-0.5">Algorithm: AES-GCM (256-bit) | IV: 96-bit Random</p>
            </div>
            <button
              onClick={handleRotateEnvelope}
              className="px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-300 border border-indigo-500/30 font-semibold transition"
            >
              Rotate Key Envelope
            </button>
          </div>
        </div>
      </Card>

      {/* Capability-based Permissions */}
      <Card title="Autonomous Agent Capability Restrictions">
        <div className="space-y-3 text-xs font-mono">
          {[
            { agent: 'Backup Agent', cap: 'read_content, encrypt_content, upload_ipfs', status: 'Enforced' },
            { agent: 'Verification Agent', cap: 'verify_storage, compare_checksums', status: 'Enforced' },
            { agent: 'Storage Agent', cap: 'replicate_storage, monitor_providers', status: 'Enforced' },
            { agent: 'Identity Agent', cap: 'monitor_dids, check_oauth_expiry', status: 'Enforced' },
            { agent: 'Recovery Agent', cap: 'create_recovery_shards, restore_verified', status: 'Enforced' },
            { agent: 'Security Agent', cap: 'quarantine_tasks, raise_threat_alerts', status: 'Enforced' },
          ].map((item, idx) => (
            <div key={idx} className="p-3 rounded-xl bg-slate-900/50 border border-indigo-950 flex items-center justify-between">
              <div>
                <p className="font-bold text-white">{item.agent}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Scopes: {item.cap}</p>
              </div>
              <Badge variant="cyan">{item.status}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

