export type UserRole = 'creator' | 'admin' | 'subscriber';

export interface IUser {
  id: string;
  email: string;
  username: string;
  displayName: string;
  role: UserRole;
  creatorId: string;
  did?: string;
  avatarUrl?: string;
  isEmailVerified: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IWallet {
  id: string;
  userId: string;
  address: string;
  chainId: number;
  walletType: 'metamask' | 'walletconnect' | 'coinbase' | 'phantom' | 'custom';
  isPrimary: boolean;
  verifiedAt: string;
  nonce?: string;
}

export interface IIdentity {
  id: string;
  userId: string;
  creatorId: string;
  did: string; // e.g. did:creator:0x... or did:key:...
  publicKey: string;
  keyType: 'Ed25519' | 'Secp256k1' | 'RSA';
  documentUri?: string;
  verificationMethod: string;
  isVerified: boolean;
  verifiedAt?: string;
  revoked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IIdentityLink {
  id: string;
  identityId: string;
  provider: 'ethereum' | 'solana' | 'google' | 'github' | 'x' | 'instagram' | 'youtube';
  externalId: string;
  proofSignature: string;
  verified: boolean;
  linkedAt: string;
}

export type SocialPlatform = 'instagram' | 'youtube' | 'facebook' | 'x' | 'tiktok';

export interface ISocialAccount {
  id: string;
  userId: string;
  platform: SocialPlatform;
  platformUserId: string;
  username: string;
  displayName: string;
  profileUrl?: string;
  avatarUrl?: string;
  status: 'connected' | 'disconnected' | 'pending_auth' | 'expired' | 'error';
  tokenExpiresAt?: string;
  lastSyncedAt?: string;
  scopes: string[];
  syncEnabled: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface IOAuthCredential {
  id: string;
  userId: string;
  socialAccountId: string;
  platform: SocialPlatform;
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  tokenType: string;
  expiresAt: string;
  iv: string;
  authTag: string;
  updatedAt: string;
}

export interface IPermission {
  id: string;
  userId: string;
  agentId: string;
  capabilities: Array<
    | 'read_content'
    | 'backup_content'
    | 'encrypt_content'
    | 'upload_ipfs'
    | 'verify_storage'
    | 'replicate_storage'
    | 'manage_audience'
    | 'create_recovery'
    | 'register_blockchain'
  >;
  grantedAt: string;
  expiresAt?: string;
  revoked: boolean;
}

export type ContentStatus = 
  | 'draft'
  | 'detected'
  | 'encrypting'
  | 'encrypted'
  | 'uploading'
  | 'backed_up'
  | 'verified'
  | 'failed'
  | 'deleted';

export interface IContentItem {
  id: string;
  userId: string;
  creatorId: string;
  title: string;
  description?: string;
  contentType: 'image' | 'video' | 'document' | 'audio' | 'archive' | 'platform_export';
  mimeType: string;
  sizeBytes: number;
  originalChecksumSha256: string;
  encryptedChecksumSha256?: string;
  platformSource: 'direct_upload' | 'instagram' | 'youtube' | 'facebook' | 'x' | 'manual';
  sourceExternalId?: string;
  sourceUrl?: string;
  status: ContentStatus;
  primaryCid?: string;
  encryptedKeyEnvelope?: string; // encrypted with user master key / identity key
  encryptionAlgo: 'AES-256-GCM';
  tags: string[];
  manifestCid?: string;
  blockchainProofTx?: string;
  blockchainProofContract?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IContentManifest {
  id: string;
  contentId: string;
  creatorId: string;
  did: string;
  manifestVersion: string;
  originalChecksumSha256: string;
  encryptedChecksumSha256: string;
  primaryCid: string;
  replicas: Array<{
    provider: string;
    cid: string;
    dealId?: string;
    verifiedAt: string;
    status: 'active' | 'pending' | 'failed';
  }>;
  encryptionMetadata: {
    algorithm: string;
    ivLength: number;
    tagLength: number;
    keyDerivation: string;
  };
  signature: string;
  signedAt: string;
  blockchainRegistered: boolean;
  transactionHash?: string;
}

export type StorageProviderType = 'ipfs_pinata' | 'ipfs_infura' | 'ipfs_local' | 'filecoin' | 'arweave';

export interface IStorageProvider {
  id: string;
  name: string;
  type: StorageProviderType;
  endpoint: string;
  isAvailable: boolean;
  priority: number;
  storageUsedBytes: number;
  latencyMs: number;
  consecutiveFailures: number;
  lastCheckedAt: string;
  config?: Record<string, any>;
}

export interface IStorageReplica {
  id: string;
  contentId: string;
  providerId: string;
  providerType: StorageProviderType;
  cid: string;
  storageStatus: 'stored' | 'verifying' | 'active' | 'offline' | 'corrupted';
  checksumSha256: string;
  lastVerifiedAt: string;
  replicaUrl?: string;
  retrievalCount: number;
  createdAt: string;
}

export interface IBackupJob {
  id: string;
  userId: string;
  contentId: string;
  socialAccountId?: string;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  step: 'detection' | 'download' | 'encryption' | 'ipfs_upload' | 'replication' | 'manifest_sign' | 'blockchain_proof' | 'complete';
  errorMessage?: string;
  retryCount: number;
  maxRetries: number;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export type AgentRole = 
  | 'backup_agent'
  | 'verification_agent'
  | 'storage_agent'
  | 'identity_agent'
  | 'monitoring_agent'
  | 'recovery_agent'
  | 'audience_agent'
  | 'security_agent';

export interface IAgentTask {
  id: string;
  agentRole: AgentRole;
  userId?: string;
  taskType: string;
  payload: Record<string, any>;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'quarantined';
  priority: number;
  attempt: number;
  maxAttempts: number;
  result?: Record<string, any>;
  error?: string;
  scheduledFor?: string;
  executedAt?: string;
  completedAt?: string;
  createdAt: string;
}

export interface IAgentEvent {
  id: string;
  agentRole: AgentRole;
  eventType: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface IRecoveryPlan {
  id: string;
  userId: string;
  creatorId: string;
  planName: string;
  trustedContacts: string[];
  shardCount: number;
  requiredShards: number;
  encryptedRecoveryPayloadCid?: string;
  status: 'active' | 'in_recovery' | 'restored' | 'disabled';
  lastValidatedAt: string;
  createdAt: string;
}

export interface IAudienceConnection {
  id: string;
  creatorId: string;
  subscriberUserId?: string;
  subscriberEmail?: string;
  subscriberWallet?: string;
  tier: 'free' | 'supporter' | 'patron';
  status: 'active' | 'revoked';
  consentProof: string;
  subscribedAt: string;
  revokedAt?: string;
}

export interface IOwnershipProof {
  id: string;
  contentId: string;
  creatorId: string;
  manifestHash: string;
  blockchain: 'hardhat_local' | 'sepolia' | 'polygon_amoy' | 'ethereum';
  contractAddress: string;
  transactionHash: string;
  blockNumber: number;
  timestamp: string;
  verifiedOnChain: boolean;
}

export interface INotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'security';
  read: boolean;
  link?: string;
  createdAt: string;
}

export interface IAuditLog {
  id: string;
  userId?: string;
  action: string;
  ipAddress?: string;
  userAgent?: string;
  resourceId?: string;
  resourceType?: string;
  status: 'success' | 'failure';
  details?: Record<string, any>;
  createdAt: string;
}

