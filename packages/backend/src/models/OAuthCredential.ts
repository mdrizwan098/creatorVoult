import mongoose, { Schema, Document } from 'mongoose';

export interface IOOAuthCredentialDoc extends Document {
  userId: mongoose.Types.ObjectId;
  socialAccountId: mongoose.Types.ObjectId;
  platform: 'instagram' | 'youtube' | 'facebook' | 'x' | 'tiktok';
  encryptedAccessToken: string;
  encryptedRefreshToken?: string;
  tokenType: string;
  expiresAt: Date;
  iv: string;
  authTag: string;
  updatedAt: Date;
}

const OAuthCredentialSchema = new Schema<IOOAuthCredentialDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    socialAccountId: { type: Schema.Types.ObjectId, ref: 'SocialAccount', required: true, index: true },
    platform: { type: String, required: true },
    encryptedAccessToken: { type: String, required: true },
    encryptedRefreshToken: { type: String },
    tokenType: { type: String, default: 'Bearer' },
    expiresAt: { type: Date, required: true },
    iv: { type: String, required: true },
    authTag: { type: String, required: true },
  },
  { timestamps: true }
);

export const OAuthCredential = mongoose.model<IOOAuthCredentialDoc>('OAuthCredential', OAuthCredentialSchema);

