import mongoose, { Schema, Document } from 'mongoose';

export interface IWalletDoc extends Document {
  userId: mongoose.Types.ObjectId;
  address: string;
  chainId: number;
  walletType: 'metamask' | 'walletconnect' | 'coinbase' | 'phantom' | 'custom';
  isPrimary: boolean;
  verifiedAt: Date;
  nonce?: string;
  createdAt: Date;
  updatedAt: Date;
}

const WalletSchema = new Schema<IWalletDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    address: { type: String, required: true, lowercase: true, trim: true, index: true },
    chainId: { type: Number, required: true, default: 1 },
    walletType: { type: String, enum: ['metamask', 'walletconnect', 'coinbase', 'phantom', 'custom'], default: 'metamask' },
    isPrimary: { type: Boolean, default: true },
    verifiedAt: { type: Date, default: Date.now },
    nonce: { type: String },
  },
  { timestamps: true }
);

WalletSchema.index({ address: 1 }, { unique: true });

export const Wallet = mongoose.model<IWalletDoc>('Wallet', WalletSchema);

