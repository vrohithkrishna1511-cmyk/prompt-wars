import mongoose from 'mongoose';

export const ITEM_CATEGORIES = [
  'Electronics',
  'Identity Cards',
  'Wallets',
  'Bags',
  'Books',
  'Accessories',
  'Keys',
  'Clothing',
  'Other',
];

const locationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    building: { type: String, trim: true, default: '' },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  { _id: false }
);

const aiAnalysisSchema = new mongoose.Schema(
  {
    structuredSummary: { type: String, default: '' },
    extractedAttributes: [{ type: String }],
    detectedColors: [{ type: String }],
    detectedBrand: { type: String, default: '' },
    visualSignature: { type: String, default: '' },
    keywords: [{ type: String }],
    source: { type: String, enum: ['gemini', 'fallback', 'seeded'], default: 'fallback' },
    analyzedAt: { type: Date },
  },
  { _id: false }
);

const lostItemSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: ITEM_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    brand: { type: String, trim: true, default: '' },
    color: { type: String, trim: true, default: '' },
    distinguishingFeatures: { type: String, trim: true, default: '' },
    privateVerificationDetails: { type: String, trim: true, default: '', select: false },
    dateLost: { type: Date, required: true },
    approximateTime: { type: String, trim: true, default: 'Afternoon' },
    location: { type: locationSchema, required: true },
    images: [{ type: String }],
    contactPreference: {
      type: String,
      enum: ['in-app', 'email', 'phone'],
      default: 'in-app',
    },
    status: {
      type: String,
      enum: ['open', 'analyzing', 'matched', 'verifying', 'recovered', 'closed', 'flagged'],
      default: 'open',
    },
    isFlagged: { type: Boolean, default: false },
    flagReason: { type: String, default: '' },
    aiAnalysis: { type: aiAnalysisSchema, default: () => ({}) },
    rewardNote: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
);

lostItemSchema.index({ category: 1, status: 1 });
lostItemSchema.index({ reporter: 1, createdAt: -1 });
lostItemSchema.index({ dateLost: -1 });
lostItemSchema.index({ title: 'text', description: 'text', brand: 'text', color: 'text' });

export const LostItem = mongoose.model('LostItem', lostItemSchema);
