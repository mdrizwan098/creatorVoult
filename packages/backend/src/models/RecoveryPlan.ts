import mongoose, { Schema, Document } from 'mongoose';

export interface IRecoveryPlanDoc extends Document {
  userId: mongoose.Types.ObjectId;
  creatorId: string;
  planName: string;
  trustedContacts: string[];
  shardCount: number;
  requiredShards: number;
  encryptedRecoveryPayloadCid?: string;
  status: 'active' | 'in_recovery' | 'restored' | 'disabled';
  lastValidatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const RecoveryPlanSchema = new Schema<IRecoveryPlanDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    creatorId: { type: String, required: true, index: true },
    planName: { type: String, required: true },
    trustedContacts: { type: [String], required: true },
    shardCount: { type: Number, required: true, default: 5 },
    requiredShards: { type: Number, required: true, default: 3 },
    encryptedRecoveryPayloadCid: { type: String },
    status: {
      type: String,
      enum: ['active', 'in_recovery', 'restored', 'disabled'],
      default: 'active',
      index: true,
    },
    lastValidatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const RecoveryPlan = mongoose.model<IRecoveryPlanDoc>('RecoveryPlan', RecoveryPlanSchema);

