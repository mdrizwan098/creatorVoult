import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentEventDoc extends Document {
  agentRole: 'backup_agent' | 'verification_agent' | 'storage_agent' | 'identity_agent' | 'monitoring_agent' | 'recovery_agent' | 'audience_agent' | 'security_agent';
  eventType: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  metadata?: Record<string, any>;
  createdAt: Date;
}

const AgentEventSchema = new Schema<IAgentEventDoc>(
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
    eventType: { type: String, required: true, index: true },
    severity: {
      type: String,
      enum: ['info', 'warning', 'error', 'critical'],
      default: 'info',
      index: true,
    },
    message: { type: String, required: true },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AgentEventSchema.index({ createdAt: -1 });

export const AgentEvent = mongoose.model<IAgentEventDoc>('AgentEvent', AgentEventSchema);

