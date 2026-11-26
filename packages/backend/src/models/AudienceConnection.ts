import mongoose, { Schema, Document } from 'mongoose';

export interface IAudienceConnectionDoc extends Document {
  creatorId: string;
  subscriberUserId?: mongoose.Types.ObjectId;
  subscriberEmail?: string;
  subscriberWallet?: string;
  tier: 'free' | 'supporter' | 'patron';
  status: 'active' | 'revoked';
  consentProof: string;
  subscribedAt: Date;
  revokedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AudienceConnectionSchema = new Schema<IAudienceConnectionDoc>(
  {
    creatorId: { type: String, required: true, index: true },
    subscriberUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    subscriberEmail: { type: String, lowercase: true, trim: true },
    subscriberWallet: { type: String, lowercase: true, trim: true },
    tier: { type: String, enum: ['free', 'supporter', 'patron'], default: 'free' },
    status: { type: String, enum: ['active', 'revoked'], default: 'active', index: true },
    consentProof: { type: String, required: true },
    subscribedAt: { type: Date, default: Date.now },
    revokedAt: { type: Date },
  },
  { timestamps: true }
);

AudienceConnectionSchema.index({ creatorId: 1, subscriberEmail: 1 });
AudienceConnectionSchema.index({ creatorId: 1, subscriberWallet: 1 });

export const AudienceConnection = mongoose.model<IAudienceConnectionDoc>('AudienceConnection', AudienceConnectionSchema);

