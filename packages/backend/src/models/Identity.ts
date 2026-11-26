import mongoose, { Schema, Document } from 'mongoose';

export interface IIdentityDoc extends Document {
  userId: mongoose.Types.ObjectId;
  creatorId: string;
  did: string;
  publicKey: string;
  keyType: 'Ed25519' | 'Secp256k1' | 'RSA';
  documentUri?: string;
  verificationMethod: string;
  isVerified: boolean;
  verifiedAt?: Date;
  revoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const IdentitySchema = new Schema<IIdentityDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    creatorId: { type: String, required: true, unique: true, index: true },
    did: { type: String, required: true, unique: true, index: true },
    publicKey: { type: String, required: true },
    keyType: { type: String, enum: ['Ed25519', 'Secp256k1', 'RSA'], default: 'Secp256k1' },
    documentUri: { type: String },
    verificationMethod: { type: String, required: true },
    isVerified: { type: Boolean, default: true },
    verifiedAt: { type: Date, default: Date.now },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Identity = mongoose.model<IIdentityDoc>('Identity', IdentitySchema);

