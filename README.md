# CreatorVault 2.0
> **Your Identity. Your Content. Your Freedom.**

CreatorVault 2.0 is a production-grade, real-time autonomous decentralized creator ecosystem. It empowers digital creators to own their sovereign identity, connect social channels, client-side encrypt original media, persist content across multi-provider IPFS & Filecoin networks, verify content integrity through autonomous AI sentinels, register immutable proofs on EVM blockchains, and maintain portable audience relationships.

---

## 🏛️ System Architecture Overview

```
                                 ┌───────────────────────────────────┐
                                 │     CreatorVault 2.0 Web UI       │
                                 │  (React 18 + Vite + TS + Tailwind)│
                                 └─────────────────┬─────────────────┘
                                                   │
                         ┌─────────────────────────┴─────────────────────────┐
                         │                                                   │
                         ▼ (Web Crypto Client-side AES-256)                  ▼ (SIWE / EIP-4361)
            ┌───────────────────────────┐                       ┌─────────────────────────┐
            │   Encrypted Media Stream  │                       │  Web3 Signature & Nonce │
            └────────────┬──────────────┘                       └────────────┬────────────┘
                         │                                                   │
                         ▼                                                   ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                          Express.js & Socket.IO Real-Time Gateway                      │
├────────────────────────────────────────────────────────────────────────────────────────┤
│  REST APIs  │  Socket.IO Pub/Sub  │  Zod Validation  │  Capability Auth  │  Audit Logs │
└───────┬───────────────────┬─────────────────────┬───────────────────┬──────────────────┘
        │                   │                     │                   │
        ▼                   ▼                     ▼                   ▼
┌──────────────┐   ┌─────────────────┐   ┌─────────────────┐   ┌────────────────────────┐
│  MongoDB DB  │   │  Redis / Event  │   │ 8 Autonomous    │   │ EVM Blockchain         │
│  Persistence │   │  Bus Stream     │   │ Agent Sentinels │   │ Smart Contracts        │
└──────────────┘   └─────────────────┘   └────────┬────────┘   └───────────┬────────────┘
                                                  │                        │
                   ┌──────────────────────────────┴──────────────┐         │
                   │ 1. Backup Agent (Encrypted IPFS Pinning)   │         │
                   │ 2. Verification Agent (SHA-256 Integrity)  │         │
                   │ 3. Storage Agent (Multi-Provider Failover) │         │
                   │ 4. Identity Agent (DID & OAuth Freshness)  │         │
                   │ 5. Monitoring Agent (Stall & Health Audit) │         │
                   │ 6. Recovery Agent (Disaster Reconstruction)│         │
                   │ 7. Audience Agent (Portable Consent Export)│         │
                   │ 8. Security Agent (Threat Quarantine)      │         │
                   └──────────────────────────────┬──────────────┘         │
                                                  │                        │
                                                  ▼                        ▼
                                   ┌─────────────────────────┐ ┌──────────────────────┐
                                   │ Multi-Provider Storage  │ │ On-Chain Registries  │
                                   │ - Local P2P IPFS Node   │ │ - Identity Registry  │
                                   │ - Filecoin Broker Rep   │ │ - Content Proof Reg  │
                                   │ - Pinata Cloud IPFS     │ │ - Recovery Policy    │
                                   │ - SHA-256 Failover Mesh │ │ - Governance Reg     │
                                   └─────────────────────────┘ └──────────────────────┘
```

---

## 📦 Monorepo Structure

```
CreatorVault/
├── packages/
│   ├── shared/                # Core types, centralized events, Zod schemas
│   │   ├── src/events.ts      # 20 SystemEventType definitions
│   │   ├── src/types.ts       # 20 Domain entities
│   │   └── src/schemas.ts     # Zod runtime validators
│   ├── contracts/             # Solidity 0.8.24 OpenZeppelin smart contracts
│   │   ├── contracts/
│   │   │   ├── CreatorIdentityRegistry.sol
│   │   │   ├── ContentProofRegistry.sol
│   │   │   ├── RecoveryPolicyRegistry.sol
│   │   │   └── GovernanceRegistry.sol
│   │   ├── test/Registry.test.ts  # Hardhat unit tests (7 passing)
│   │   └── scripts/deploy.ts
│   ├── backend/               # Node.js + Express + TypeScript + Socket.IO
│   │   ├── src/agents/        # 8 Executable Autonomous Agent Workers
│   │   ├── src/services/      # AES-256-GCM, IPFS Multi-Provider, W3C DID, Connectors
│   │   ├── src/orchestrator/  # Task queue, capabilities, event bus, emergency stop
│   │   ├── src/models/        # 20 Mongoose persistence models
│   │   ├── src/routes/        # REST APIs for Auth, Content, Agents, Storage, etc.
│   │   └── test/backend.test.ts   # Integration test suite (11 passing)
│   └── frontend/              # React 18 + Vite + Tailwind CSS + Lucide
│       ├── src/lib/crypto.ts  # Web Crypto API client-side encryption
│       ├── src/context/       # AuthContext, WalletContext, SocketContext
│       ├── src/components/    # Sidebar, Navbar, Card, Badge, Modal
│       └── src/pages/         # All 19 functional pages
├── docker/                    # Dockerfiles & docker-compose.yml
├── .env.example               # Full environment configuration template
└── package.json               # Root npm workspace
```

---

## 🛡️ The 8 Autonomous AI Agents

Every agent is a real executable service worker managed by `AgentOrchestrator`:

1. **Backup Agent**: Scans queued content items, executes AES-256-GCM authenticated encryption, pins chunks to primary IPFS, replicates to independent secondary storage, signs content manifests, and registers immutable proofs on-chain.
2. **Verification Agent**: Continuously retrieves stored CIDs across nodes, recalculates SHA-256 multihash checksums, validates cryptographic integrity, and alerts if corrupted.
3. **Storage Agent**: Monitors latency and availability of all storage providers, ensures $\ge 2$ replicas exist per manifest, and initiates failover when nodes degrade.
4. **Identity Agent**: Audits W3C DIDs, validates signature freshness, and detects expiring social authorizations.
5. **Monitoring Agent**: Watches job queues for stalled processes, tracks WebSocket heartbeats, and re-queues interrupted tasks.
6. **Recovery Agent**: Implements multi-shard key restoration and reconstructs full content portfolios from verified independent replicas.
7. **Audience Agent**: Manages voluntary, privacy-first subscriber connections and generates cryptographically verifiable portable audience exports (JSON).
8. **Security Agent**: Monitors repeated authentication failures, detects brute-force threats, and automatically quarantines compromised tasks.

---

## 🚀 Quickstart & Local Development

### 1. Prerequisites
- **Node.js** v20+ or v24
- **npm** v10+

### 2. Install Dependencies
```bash
npm install
```

### 3. Build All Packages
```bash
npm run build
```

### 4. Run Automated Test Suites
Run the smart contract tests:
```bash
npm run test --workspace=@creatorvault/contracts
```
Run the backend integration test suite (covering authentication, Web3 SIWE, IPFS storage, AES-256 encryption, autonomous agents, and failover):
```bash
npm run test --workspace=@creatorvault/backend
```
Run the frontend unit tests:
```bash
npm run test --workspace=@creatorvault/frontend
```

### 5. Launch the Development Services
Start the backend & autonomous agent network:
```bash
npm run dev:backend
```
In a separate terminal, launch the frontend application:
```bash
npm run dev:frontend
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧪 Section 20 Acceptance Test Walkthrough

The test suite in `packages/backend/test/backend.test.ts` validates the complete 18-step workflow:
1. **User Registration**: `POST /api/auth/register` creates user & generates unique Creator ID.
2. **Wallet Connection & SIWE**: Requests EIP-4361 challenge, signs with Secp256k1 private key, and verifies signature.
3. **Decentralized Identity (DID)**: Anchors W3C DID document and registers on-chain commitment.
4. **Content Upload & Detection**: Files encrypted client-side using Web Crypto API.
5. **Autonomous Backup Agent**: Encrypts payload with AES-256-GCM, uploads to IPFS, and pins CID.
6. **Multi-Provider Replication**: Creates independent secondary replica on Filecoin broker.
7. **Integrity Verification**: Verification Agent fetches CID, recalculates SHA-256 hash, and verifies integrity.
8. **Blockchain Proof**: Generates signed manifest and commits transaction on EVM testnet.
9. **Real-Time WebSockets**: Publishes events over Socket.IO to connected clients.
10. **Storage Provider Failover**: Primary local node simulated offline; Storage Service automatically retrieves content from secondary replica without disruption.
11. **Disaster Recovery**: Reconstructs creator's portfolio from surviving replicas.
12. **Portable Audience Export**: Subscribes with verified consent and exports connections as portable JSON.

---

## 🚢 Docker Deployment

Deploy the entire ecosystem with Docker Compose:
```bash
docker-compose -f docker/docker-compose.yml up --build
```
This deploys:
- **MongoDB 7.0** on port 27017
- **Redis 7** on port 6379
- **CreatorVault Backend & Agents** on port 5000
- **CreatorVault Frontend (Nginx)** on port 3000

---

## 📜 License
Licensed under the Apache License, Version 2.0.

