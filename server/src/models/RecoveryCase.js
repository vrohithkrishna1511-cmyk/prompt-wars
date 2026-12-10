import mongoose from 'mongoose';

export const RECOVERY_STAGES = [
  'Report Submitted',
  'AI Analysis Completed',
  'Potential Match Found',
  'Ownership Verification',
  'Finder Confirmation',
  'Collection Scheduled',
  'Item Successfully Recovered',
];

const stageHistorySchema = new mongoose.Schema(
  {
    stage: { type: String, enum: RECOVERY_STAGES, required: true },
    completedAt: { type: Date, default: Date.now },
    actor: { type: String, default: 'System' },
    note: { type: String, default: '' },
  },
  { _id: false }
);

const recoveryCaseSchema = new mongoose.Schema(
  {
    match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
    lostItem: { type: mongoose.Schema.Types.ObjectId, ref: 'LostItem', required: true },
    foundItem: { type: mongoose.Schema.Types.ObjectId, ref: 'FoundItem', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    finder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    currentStageIndex: { type: Number, default: 2, min: 0, max: 6 },
    currentStage: { type: String, enum: RECOVERY_STAGES, default: 'Potential Match Found' },
    stageHistory: [stageHistorySchema],
    collectionDetails: {
      pickupPoint: { type: String, default: 'Central Security & Lost Property Desk' },
      scheduledTime: { type: Date },
      handoverCode: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
    confirmations: {
      claimantConfirmed: { type: Boolean, default: false },
      finderConfirmed: { type: Boolean, default: false },
      adminConfirmed: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: ['active', 'disputed', 'recovered', 'cancelled'],
      default: 'active',
    },
    coordinatorSuggestion: { type: String, default: '' },
  },
  { timestamps: true }
);

recoveryCaseSchema.index({ claimant: 1, status: 1 });
recoveryCaseSchema.index({ finder: 1, status: 1 });
recoveryCaseSchema.index({ match: 1 });

export const RecoveryCase = mongoose.model('RecoveryCase', recoveryCaseSchema);
