import mongoose from 'mongoose';

const agentActivitySchema = new mongoose.Schema(
  {
    agentName: {
      type: String,
      enum: [
        'Report Analysis Agent',
        'Image Analysis Agent',
        'Matchmaking Agent',
        'Verification Agent',
        'Notification Agent',
        'Recovery Coordinator Agent',
      ],
      required: true,
    },
    task: { type: String, required: true },
    status: {
      type: String,
      enum: ['queued', 'processing', 'completed', 'retrying', 'failed'],
      default: 'completed',
    },
    progress: { type: Number, min: 0, max: 100, default: 100 },
    engineSource: {
      type: String,
      enum: ['gemini-ai', 'fallback-deterministic', 'simulated-demo'],
      default: 'fallback-deterministic',
    },
    relatedItemId: { type: mongoose.Schema.Types.ObjectId },
    relatedMatchId: { type: mongoose.Schema.Types.ObjectId },
    details: { type: String, default: '' },
    errorMessage: { type: String, default: '' },
    retryCount: { type: Number, default: 0 },
    durationMs: { type: Number, default: 240 },
  },
  { timestamps: true }
);

agentActivitySchema.index({ agentName: 1, createdAt: -1 });
agentActivitySchema.index({ createdAt: -1 });

export const AgentActivity = mongoose.model('AgentActivity', agentActivitySchema);
