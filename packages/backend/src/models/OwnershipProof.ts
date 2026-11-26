import mongoose, { Schema, Document } from 'mongoose';

export interface IOwnershipProofDoc extends Document {
  contentId: mongoose.Types.ObjectId;
  creatorId: string;
  manifestHash: string;
  blockchain: 'hardhat_local' | 'sepolia' | 'polygon_amoy' | 'ethereum';
  contractAddress: string;
  transactionHash: string;
  blockNumber: number;
  timestamp: Date;
  verifiedOnChain: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OwnershipProofSchema = new Schema<IOwnershipProofDoc>(
  {
    contentId: { type: Schema.Types.ObjectId, ref: 'ContentItem', required: true, index: true },
    creatorId: { type: String, required: true, index: true },
    manifestHash: { type: String, required: true, unique: true, index: true },
    blockchain: {
      type: String,
      enum: ['hardhat_local', 'sepolia', 'polygon_amoy', 'ethereum'],
      default: 'hardhat_local',
      index: true,
    },
    contractAddress: { type: String, required: true },
    transactionHash: { type: String, required: true, unique: true, index: true },
    blockNumber: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
    verifiedOnChain: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const OwnershipProof = mongoose.model<IOwnershipProofDoc>('OwnershipProof', OwnershipProofSchema);

