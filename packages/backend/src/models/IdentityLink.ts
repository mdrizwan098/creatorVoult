import mongoose, { Schema, Document } from 'mongoose';

export interface IIdentityLinkDoc extends Document {
  identityId: mongoose.Types.ObjectId;
  provider: 'ethereum' | 'solana' | 'google' | 'github' | 'x' | 'instagram' | 'youtube';
  externalId: string;
  proofSignature: string;
  verified: boolean;
  linkedAt: Date;
}

const IdentityLinkSchema = new Schema<IIdentityLinkDoc>(
  {
    identityId: { type: Schema.Types.ObjectId, ref: 'Identity', required: true, index: true },
    provider: { type: String, required: true },
    externalId: { type: String, required: true },
    proofSignature: { type: String, required: true },
    verified: { type: Boolean, default: true },
    linkedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

IdentityLinkSchema.index({ identityId: 1, provider: 1, externalId: 1 }, { unique: true });

export const IdentityLink = mongoose.model<IIdentityLinkDoc>('IdentityLink', IdentityLinkSchema);

