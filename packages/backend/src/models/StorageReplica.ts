import mongoose, { Schema, Document } from 'mongoose';

export interface IStorageReplicaDoc extends Document {
  contentId: mongoose.Types.ObjectId;
  providerId: mongoose.Types.ObjectId;
  providerType: 'ipfs_pinata' | 'ipfs_infura' | 'ipfs_local' | 'filecoin' | 'arweave';
  cid: string;
  storageStatus: 'stored' | 'verifying' | 'active' | 'offline' | 'corrupted';
  checksumSha256: string;
  lastVerifiedAt: Date;
  replicaUrl?: string;
  retrievalCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const StorageReplicaSchema = new Schema<IStorageReplicaDoc>(
  {
    contentId: { type: Schema.Types.ObjectId, ref: 'ContentItem', required: true, index: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'StorageProvider', required: true, index: true },
    providerType: { type: String, required: true },
    cid: { type: String, required: true, index: true },
    storageStatus: {
      type: String,
      enum: ['stored', 'verifying', 'active', 'offline', 'corrupted'],
      default: 'stored',
      index: true,
    },
    checksumSha256: { type: String, required: true },
    lastVerifiedAt: { type: Date, default: Date.now },
    replicaUrl: { type: String },
    retrievalCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

StorageReplicaSchema.index({ contentId: 1, providerId: 1 }, { unique: true });

export const StorageReplica = mongoose.model<IStorageReplicaDoc>('StorageReplica', StorageReplicaSchema);

