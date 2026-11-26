import { z } from 'zod';

export const RegisterSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8),
  displayName: z.string().min(2).max(50)
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const WalletChallengeSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  chainId: z.number().int().positive()
});

export const WalletVerifySchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  signature: z.string(),
  message: z.string()
});

export const CreateDidSchema = z.object({
  creatorId: z.string().min(3),
  publicKey: z.string(),
  keyType: z.enum(['Ed25519', 'Secp256k1', 'RSA']).default('Secp256k1'),
  signature: z.string()
});

export const ContentUploadMetaSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  contentType: z.enum(['image', 'video', 'document', 'audio', 'archive', 'platform_export']),
  platformSource: z.enum(['direct_upload', 'instagram', 'youtube', 'facebook', 'x', 'manual']).default('direct_upload'),
  tags: z.array(z.string()).default([]),
  originalChecksumSha256: z.string().min(32),
  encryptedChecksumSha256: z.string().min(32),
  encryptedKeyEnvelope: z.string().optional()
});

export const AgentActionSchema = z.object({
  agentRole: z.enum([
    'backup_agent',
    'verification_agent',
    'storage_agent',
    'identity_agent',
    'monitoring_agent',
    'recovery_agent',
    'audience_agent',
    'security_agent'
  ]),
  action: z.enum(['start', 'pause', 'stop', 'trigger_task', 'quarantine']),
  taskId: z.string().optional(),
  payload: z.record(z.any()).optional()
});

export const RecoveryPlanSchema = z.object({
  planName: z.string().min(3).max(100),
  trustedContacts: z.array(z.string().email()).min(1),
  shardCount: z.number().int().min(2).max(10),
  requiredShards: z.number().int().min(2).max(10)
});

export const AudienceSubscribeSchema = z.object({
  creatorId: z.string(),
  subscriberEmail: z.string().email().optional(),
  subscriberWallet: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional(),
  tier: z.enum(['free', 'supporter', 'patron']).default('free'),
  consentProof: z.string().min(5)
});

