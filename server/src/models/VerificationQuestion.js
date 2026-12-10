import mongoose from 'mongoose';

const verificationQuestionSchema = new mongoose.Schema(
  {
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'VerificationSession', required: true },
    prompt: { type: String, required: true },
    category: {
      type: String,
      enum: ['hidden-mark', 'sticker-accessory', 'wallpaper-case', 'unseen-feature', 'contents'],
      default: 'unseen-feature',
    },
    hint: { type: String, default: '' },
    expectedKeywords: [{ type: String, select: false }],
    referenceAnswer: { type: String, default: '', select: false },
    claimantAnswer: { type: String, default: '' },
    aiEvaluationScore: { type: Number, min: 0, max: 100, default: null },
    aiEvaluationNote: { type: String, default: '' },
  },
  { timestamps: true }
);

verificationQuestionSchema.index({ session: 1 });

export const VerificationQuestion = mongoose.model('VerificationQuestion', verificationQuestionSchema);
