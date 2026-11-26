import mongoose, { Schema, Document } from 'mongoose';

export interface IStorageProviderDoc extends Document {
  name: string;
  type: 'ipfs_pinata' | 'ipfs_infura' | 'ipfs_local' | 'filecoin' | 'arweave';
  endpoint: string;
  isAvailable: boolean;
  priority: number;
  storageUsedBytes: number;
  latencyMs: number;
  consecutiveFailures: number;
  lastCheckedAt: Date;
  config?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const StorageProviderSchema = new Schema<IStorageProviderDoc>(
  {
    name: { type: String, required: true, unique: true },
    type: {
      type: String,
      enum: ['ipfs_pinata', 'ipfs_infura', 'ipfs_local', 'filecoin', 'arweave'],
      required: true,
      index: true,
    },
    endpoint: { type: String, required: true },
    isAvailable: { type: Boolean, default: true, index: true },
    priority: { type: Number, default: 1 },
    storageUsedBytes: { type: Number, default: 0 },
    latencyMs: { type: Number, default: 45 },
    consecutiveFailures: { type: Number, default: 0 },
    lastCheckedAt: { type: Date, default: Date.now },
    config: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export const StorageProvider = mongoose.model<IStorageProviderDoc>('StorageProvider', StorageProviderSchema);

