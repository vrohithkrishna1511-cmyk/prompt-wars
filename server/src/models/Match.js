import mongoose from 'mongoose';

const scoreBreakdownSchema = new mongoose.Schema(
  {
    imageSimilarity: { type: Number, required: true, min: 0, max: 100 },
    descriptionSimilarity: { type: Number, required: true, min: 0, max: 100 },
    attributeMatch: { type: Number, required: true, min: 0, max: 100 },
    locationProximity: { type: Number, required: true, min: 0, max: 100 },
    timeProximity: { type: Number, required: true, min: 0, max: 100 },
  },
  { _id: false }
);

const matchSchema = new mongoose.Schema(
  {
    lostItem: { type: mongoose.Schema.Types.ObjectId, ref: 'LostItem', required: true },
    foundItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoundItem', required: true },
    confidenceScore: { type: Number, required: true, min: 0, max: 100 },
    confidenceLevel: { type: String, enum: ['High', 'Medium', 'Low'], required: true },
    scoreBreakdown: { type: scoreBreakdownSchema, required: true },
    distanceMeters: { type: Number, default: 0 },
    timeDifferenceHours: { type: Number, default: 0 },
    matchingReasons: [{ type: String }],
    differences: [{ type: String }],
    aiExplanation: { type: String, required: true },
    recommendedAction: { type: String, required: true },
    engineSource: {
      type: String,
      enum: ['gemini-ai', 'fallback-deterministic', 'demo-precomputed'],
      default: 'fallback-deterministic',
    },
    status: {
      type: String,
      enum: ['pending', 'verifying', 'verified', 'rejected', 'recovered'],
      default: 'pending',
    },
    rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejectionReason: { type: String, default: '' },
    disclaimer: {
      type: String,
      default:
        'AI confidence identifies a potential match only and does not constitute proof of ownership.',
    },
  },
  { timestamps: true }
);

matchSchema.index({ lostItem: 1, foundItem: 1 }, { unique: true });
matchSchema.index({ confidenceScore: -1, status: 1 });

export const Match = mongoose.model('Match', matchSchema);
