import mongoose, { Schema, Document } from 'mongoose';

export interface IContentItemDoc extends Document {
  userId: mongoose.Types.ObjectId;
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
  status: 'draft' | 'detected' | 'encrypting' | 'encrypted' | 'uploading' | 'backed_up' | 'verified' | 'failed' | 'deleted';
  primaryCid?: string;
  encryptedKeyEnvelope?: string;
  encryptionAlgo: 'AES-256-GCM';
  tags: string[];
  manifestCid?: string;
  blockchainProofTx?: string;
  blockchainProofContract?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContentItemSchema = new Schema<IContentItemDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    creatorId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    contentType: {
      type: String,
      enum: ['image', 'video', 'document', 'audio', 'archive', 'platform_export'],
      required: true,
      index: true,
    },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    originalChecksumSha256: { type: String, required: true, index: true },
    encryptedChecksumSha256: { type: String, index: true },
    platformSource: {
      type: String,
      enum: ['direct_upload', 'instagram', 'youtube', 'facebook', 'x', 'manual'],
      default: 'direct_upload',
      index: true,
    },
    sourceExternalId: { type: String },
    sourceUrl: { type: String },
    status: {
      type: String,
      enum: ['draft', 'detected', 'encrypting', 'encrypted', 'uploading', 'backed_up', 'verified', 'failed', 'deleted'],
      default: 'draft',
      index: true,
    },
    primaryCid: { type: String, index: true },
    encryptedKeyEnvelope: { type: String },
    encryptionAlgo: { type: String, default: 'AES-256-GCM' },
    tags: { type: [String], default: [] },
    manifestCid: { type: String },
    blockchainProofTx: { type: String },
    blockchainProofContract: { type: String },
  },
  { timestamps: true }
);

ContentItemSchema.index({ creatorId: 1, createdAt: -1 });

export const ContentItem = mongoose.model<IContentItemDoc>('ContentItem', ContentItemSchema);

