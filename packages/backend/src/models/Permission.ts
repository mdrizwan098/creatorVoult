import mongoose, { Schema, Document } from 'mongoose';

export interface IPermissionDoc extends Document {
  userId: mongoose.Types.ObjectId;
  agentId: string;
  capabilities: string[];
  grantedAt: Date;
  expiresAt?: Date;
  revoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PermissionSchema = new Schema<IPermissionDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    agentId: { type: String, required: true, index: true },
    capabilities: { type: [String], default: [] },
    grantedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date },
    revoked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

PermissionSchema.index({ userId: 1, agentId: 1 }, { unique: true });

export const Permission = mongoose.model<IPermissionDoc>('Permission', PermissionSchema);

