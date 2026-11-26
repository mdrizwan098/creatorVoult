import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentTaskDoc extends Document {
  agentRole: 'backup_agent' | 'verification_agent' | 'storage_agent' | 'identity_agent' | 'monitoring_agent' | 'recovery_agent' | 'audience_agent' | 'security_agent';
  userId?: mongoose.Types.ObjectId;
  taskType: string;
  payload: Record<string, any>;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'quarantined';
  priority: number;
  attempt: number;
  maxAttempts: number;
  result?: Record<string, any>;
  error?: string;
  scheduledFor?: Date;
  executedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AgentTaskSchema = new Schema<IAgentTaskDoc>(
  {
    agentRole: {
      type: String,
      enum: [
        'backup_agent',
        'verification_agent',
        'storage_agent',
        'identity_agent',
        'monitoring_agent',
        'recovery_agent',
        'audience_agent',
        'security_agent',
      ],
      required: true,
      index: true,
    },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    taskType: { type: String, required: true },
    payload: { type: Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed', 'failed', 'quarantined'],
      default: 'pending',
      index: true,
    },
    priority: { type: Number, default: 5 },
    attempt: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    result: { type: Schema.Types.Mixed },
    error: { type: String },
    scheduledFor: { type: Date },
    executedAt: { type: Date },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

AgentTaskSchema.index({ status: 1, priority: -1, createdAt: 1 });

export const AgentTask = mongoose.model<IAgentTaskDoc>('AgentTask', AgentTaskSchema);

