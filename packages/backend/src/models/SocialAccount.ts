import mongoose, { Schema, Document } from 'mongoose';

export interface ISocialAccountDoc extends Document {
  userId: mongoose.Types.ObjectId;
  platform: 'instagram' | 'youtube' | 'facebook' | 'x' | 'tiktok';
  platformUserId: string;
  username: string;
  displayName: string;
  profileUrl?: string;
  avatarUrl?: string;
  status: 'connected' | 'disconnected' | 'pending_auth' | 'expired' | 'error';
  tokenExpiresAt?: Date;
  lastSyncedAt?: Date;
  scopes: string[];
  syncEnabled: boolean;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const SocialAccountSchema = new Schema<ISocialAccountDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    platform: { type: String, enum: ['instagram', 'youtube', 'facebook', 'x', 'tiktok'], required: true },
    platformUserId: { type: String, required: true },
    username: { type: String, required: true },
    displayName: { type: String, required: true },
    profileUrl: { type: String },
    avatarUrl: { type: String },
    status: { type: String, enum: ['connected', 'disconnected', 'pending_auth', 'expired', 'error'], default: 'connected' },
    tokenExpiresAt: { type: Date },
    lastSyncedAt: { type: Date },
    scopes: { type: [String], default: [] },
    syncEnabled: { type: Boolean, default: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

SocialAccountSchema.index({ userId: 1, platform: 1, platformUserId: 1 }, { unique: true });

export const SocialAccount = mongoose.model<ISocialAccountDoc>('SocialAccount', SocialAccountSchema);

