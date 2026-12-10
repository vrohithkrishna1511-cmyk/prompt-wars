import mongoose from 'mongoose';

const verificationSessionSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    lostItem: { type: mongoose.Schema.Types.ObjectId, ref: 'LostItem', required: true },
    foundItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoundItem', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    finder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'VerificationQuestion' }],
    status: {
      type: String,
      enum: ['awaiting-answers', 'under-review', 'approved', 'rejected', 'flagged'],
      default: 'awaiting-answers',
    },
    overallConfidence: { type: Number, min: 0, max: 100, default: null },
    aiAssessment: { type: String, default: '' },
    suspiciousFlags: [{ type: String }],
    engineSource: {
      type: String,
      enum: ['gemini-ai', 'fallback-deterministic', 'demo-precomputed'],
      default: 'fallback-deterministic',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reviewerNotes: { type: String, default: '' },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

verificationSessionSchema.index({ claimant: 1, status: 1 });
verificationSessionSchema.index({ match: 1 });

export const VerificationSession = mongoose.model('VerificationSession', verificationSessionSchema);
