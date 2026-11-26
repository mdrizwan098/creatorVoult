import mongoose, { Schema, Document } from 'mongoose';

export interface IBackupJobDoc extends Document {
  userId: mongoose.Types.ObjectId;
  contentId: mongoose.Types.ObjectId;
  socialAccountId?: mongoose.Types.ObjectId;
  status: 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';
  progress: number;
  step: 'detection' | 'download' | 'encryption' | 'ipfs_upload' | 'replication' | 'manifest_sign' | 'blockchain_proof' | 'complete';
  errorMessage?: string;
  retryCount: number;
  maxRetries: number;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BackupJobSchema = new Schema<IBackupJobDoc>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    contentId: { type: Schema.Types.ObjectId, ref: 'ContentItem', required: true, index: true },
    socialAccountId: { type: Schema.Types.ObjectId, ref: 'SocialAccount' },
    status: {
      type: String,
      enum: ['queued', 'running', 'completed', 'failed', 'cancelled'],
      default: 'queued',
      index: true,
    },
    progress: { type: Number, default: 0 },
    step: {
      type: String,
      enum: ['detection', 'download', 'encryption', 'ipfs_upload', 'replication', 'manifest_sign', 'blockchain_proof', 'complete'],
      default: 'detection',
      index: true,
    },
    errorMessage: { type: String },
    retryCount: { type: Number, default: 0 },
    maxRetries: { type: Number, default: 3 },
    startedAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

export const BackupJob = mongoose.model<IBackupJobDoc>('BackupJob', BackupJobSchema);

