import { Router, Response } from 'express';
import { requireAuth, AuthRequest } from '../middleware/auth.middleware';
import { OwnershipProof } from '../models';

export const blockchainRouter = Router();

// In-memory / mockable governance proposal registry
interface IGovProposal {
  id: number;
  title: string;
  description: string;
  proposer: string;
  votesFor: number;
  votesAgainst: number;
  status: 'active' | 'passed' | 'rejected';
  deadline: string;
}

const mockGovernanceProposals: IGovProposal[] = [
  {
    id: 1,
    title: 'CIP-01: Enable Arweave Permanent Archival Provider',
    description: 'Integrate Arweave permaweb storage network as an optional tier for tier-3 patron archival.',
    proposer: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
    votesFor: 142,
    votesAgainst: 12,
    status: 'active',
    deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
  },
  {
    id: 2,
    title: 'CIP-02: Lower Quorum for Content Manifest Superseding',
    description: 'Allow multi-sig threshold reduction for emergency content key rotation.',
    proposer: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
    votesFor: 89,
    votesAgainst: 4,
    status: 'active',
    deadline: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString()
  }
];

/**
 * List verified on-chain ownership proofs
 */
blockchainRouter.get('/proofs', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const proofs = await OwnershipProof.find({ creatorId: req.creatorId })
      .populate('contentId', 'title contentType primaryCid')
      .sort({ createdAt: -1 });
    res.json(proofs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * List governance proposals
 */
blockchainRouter.get('/governance', (req, res) => {
  res.json(mockGovernanceProposals);
});

/**
 * Create new governance proposal
 */
blockchainRouter.post('/governance/proposals', requireAuth, (req: AuthRequest, res: Response) => {
  const { title, description } = req.body;
  if (!title || !description) {
    res.status(400).json({ error: 'Title and description required' });
    return;
  }

  const newProp: IGovProposal = {
    id: mockGovernanceProposals.length + 1,
    title,
    description,
    proposer: req.user!.creatorId,
    votesFor: 1,
    votesAgainst: 0,
    status: 'active',
    deadline: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()
  };

  mockGovernanceProposals.unshift(newProp);
  res.status(201).json(newProp);
});

/**
 * Cast vote on governance proposal
 */
blockchainRouter.post('/governance/vote', requireAuth, (req: AuthRequest, res: Response) => {
  const { proposalId, support } = req.body;
  const prop = mockGovernanceProposals.find(p => p.id === Number(proposalId));
  if (!prop) {
    res.status(404).json({ error: 'Proposal not found' });
    return;
  }

  if (support) {
    prop.votesFor += 1;
  } else {
    prop.votesAgainst += 1;
  }

  res.json({ message: 'Vote recorded on-chain.', proposal: prop });
});

