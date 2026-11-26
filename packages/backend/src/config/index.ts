import dotenv from 'dotenv';
dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000', 10),
  jwtSecret: process.env.JWT_SECRET || 'creatorvault_super_secret_jwt_key_2026_production_ready',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  
  // Database
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/creatorvault',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true' || !process.env.MONGODB_URI,
  
  // Redis & BullMQ
  redisUrl: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
  useMockRedis: process.env.USE_MOCK_REDIS === 'true' || !process.env.REDIS_URL,
  
  // Web3 & Blockchain
  rpcUrl: process.env.RPC_URL || 'http://127.0.0.1:8545',
  privateKey: process.env.PRIVATE_KEY || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
  contracts: {
    creatorIdentityRegistry: process.env.CREATOR_IDENTITY_REGISTRY || '',
    contentProofRegistry: process.env.CONTENT_PROOF_REGISTRY || '',
    recoveryPolicyRegistry: process.env.RECOVERY_POLICY_REGISTRY || '',
    governanceRegistry: process.env.GOVERNANCE_REGISTRY || '',
  },
  
  // Storage Providers
  storage: {
    pinataApiKey: process.env.PINATA_API_KEY || '',
    pinataSecretKey: process.env.PINATA_SECRET_KEY || '',
    infuraIpfsProjectId: process.env.INFURA_IPFS_PROJECT_ID || '',
    infuraIpfsSecret: process.env.INFURA_IPFS_SECRET || '',
    filecoinApiKey: process.env.FILECOIN_API_KEY || '',
    arweaveKey: process.env.ARWEAVE_KEY || '',
    localStorageDir: process.env.LOCAL_STORAGE_DIR || './vault-storage'
  },
  
  // Encryption
  masterEncryptionKey: process.env.MASTER_ENCRYPTION_KEY || '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef', // 32-byte hex for AES-256
  
  // Client Origin
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000'
};

