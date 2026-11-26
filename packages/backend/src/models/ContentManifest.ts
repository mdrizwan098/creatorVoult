import mongoose, { Schema, Document } from 'mongoose';

export interface IContentManifestDoc extends Document {
  contentId: mongoose.Types.ObjectId;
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
    verifiedAt: Date;
    status: 'active' | 'pending' | 'failed';
  }>;
  encryptionMetadata: {
    algorithm: string;
    ivLength: number;
    tagLength: number;
    keyDerivation: string;
  };
  signature: string;
  signedAt: Date;
  blockchainRegistered: boolean;
  transactionHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ContentManifestSchema = new Schema<IContentManifestDoc>(
  {
    contentId: { type: Schema.Types.ObjectId, ref: 'ContentItem', required: true, index: true },
    creatorId: { type: String, required: true, index: true },
    did: { type: String, required: true },
    manifestVersion: { type: String, default: '2.0.0' },
    originalChecksumSha256: { type: String, required: true },
    encryptedChecksumSha256: { type: String, required: true },
    primaryCid: { type: String, required: true, index: true },
    replicas: [
      {
        provider: { type: String, required: true },
        cid: { type: String, required: true },
        dealId: { type: String },
        verifiedAt: { type: Date, default: Date.now },
        status: { type: String, enum: ['active', 'pending', 'failed'], default: 'active' },
      },
    ],
    encryptionMetadata: {
      algorithm: { type: String, default: 'AES-256-GCM' },
      ivLength: { type: Number, default: 12 },
      tagLength: { type: Number, default: 16 },
      keyDerivation: { type: String, default: 'PBKDF2/WebCrypto' },
    },
    signature: { type: String, required: true },
    signedAt: { type: Date, default: Date.now },
    blockchainRegistered: { type: Boolean, default: false },
    transactionHash: { type: String },
  },
  { timestamps: true }
);

export const ContentManifest = mongoose.model<IContentManifestDoc>('ContentManifest', ContentManifestSchema);

