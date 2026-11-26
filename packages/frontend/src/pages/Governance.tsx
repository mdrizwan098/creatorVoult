import React, { useEffect, useState } from 'react';
import {
  Vote,
  CheckCircle2,
  ThumbsUp,
  ThumbsDown,
  Plus,
  RefreshCw,
  ExternalLink
} from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { Modal } from '../components/Modal';

export const Governance: React.FC = () => {
  const [proposals, setProposals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [votingMsg, setVotingMsg] = useState<string | null>(null);

  const fetchProposals = async () => {
    try {
      const res = await api.get('/blockchain/governance');
      setProposals(res.data || []);
    } catch (err) {
      console.warn('Failed to load governance proposals:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProposals();
  }, []);

  const handleVote = async (proposalId: number, support: boolean) => {
    try {
      const res = await api.post('/blockchain/governance/vote', { proposalId, support });
      setVotingMsg(`Vote cast for proposal #${proposalId}!`);
      fetchProposals();
      setTimeout(() => setVotingMsg(null), 3000);
    } catch (err: any) {
      alert(err.message || 'Voting failed');
    }
  };

  const handleCreateProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/blockchain/governance/proposals', { title, description });
      setIsModalOpen(false);
      setTitle('');
      setDescription('');
      fetchProposals();
    } catch (err: any) {
      alert(err.message || 'Failed to submit proposal');
    }
  };

  return (
    <div className="space-y-8 animate-fade-in max-w-4xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-indigo-950/60">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Protocol Governance
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Community Proposals, Protocol Parameter Decisions, & On-Chain Voting
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:opacity-95 text-white text-xs font-semibold shadow-neon transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Proposal</span>
        </button>
      </div>

      {votingMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{votingMsg}</span>
        </div>
      )}

      {/* Proposals list */}
      <div className="space-y-4">
        {loading ? (
          <p className="text-xs text-slate-400 py-6 text-center">Loading proposals...</p>
        ) : (
          proposals.map((p) => (
            <Card key={p.id}>
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <h3 className="text-base font-bold text-white">#{p.id} {p.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{p.description}</p>
                </div>
                <Badge variant={p.status === 'active' ? 'cyan' : 'success'}>
                  {p.status}
                </Badge>
              </div>

              <div className="mt-4 pt-3 border-t border-indigo-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
                  <span className="text-emerald-400">For: {p.votesFor}</span>
                  <span className="text-rose-400">Against: {p.votesAgainst}</span>
                  <span className="text-slate-500 text-[11px]">Proposer: {p.proposer.slice(0, 10)}...</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleVote(p.id, true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-400 text-xs font-semibold transition"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Support</span>
                  </button>
                  <button
                    onClick={() => handleVote(p.id, false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 text-rose-400 text-xs font-semibold transition"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>Oppose</span>
                  </button>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Submit Protocol Governance Proposal"
      >
        <form onSubmit={handleCreateProposal} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Proposal Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. CIP-03: Add IPFS Cluster Node in Singapore"
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-slate-300 font-medium mb-1">Detailed Rationale & Specification</label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain rationale, impact, and parameters..."
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-indigo-950 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition shadow-neon"
          >
            Submit Proposal
          </button>
        </form>
      </Modal>
    </div>
  );
};

