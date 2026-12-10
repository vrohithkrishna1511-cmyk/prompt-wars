import mongoose from 'mongoose';
import { ITEM_CATEGORIES } from './LostItem.js';

const foundItemSchema = new mongoose.Schema(
  {
    finder: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: { type: String, enum: ITEM_CATEGORIES, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    brand: { type: String, trim: true, default: '' },
    color: { type: String, trim: true, default: '' },
    distinguishingFeatures: { type: String, trim: true, default: '' },
    privateInspectionNotes: { type: String, trim: true, default: '', select: false },
    containsSensitiveIdInfo: { type: Boolean, default: false },
    dateFound: { type: Date, required: true },
    approximateTime: { type: String, trim: true, default: 'Afternoon' },
    location: {
      name: { type: String, required: true, trim: true },
      building: { type: String, trim: true, default: '' },
      coordinates: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
      },
    },
    storageLocation: { type: String, required: true, trim: true, default: 'Campus Security Desk' },
    images: [{ type: String }],
    contactPreference: {
      type: String,
      enum: ['in-app', 'security-desk', 'email'],
      default: 'in-app',
    },
    isAnonymous: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['available', 'analyzing', 'matched', 'verifying', 'recovered', 'archived', 'flagged'],
      default: 'available',
    },
    isFlagged: { type: Boolean, default: false },
    flagReason: { type: String, default: '' },
    aiAnalysis: {
      structuredSummary: { type: String, default: '' },
      extractedAttributes: [{ type: String }],
      detectedColors: [{ type: String }],
      detectedBrand: { type: String, default: '' },
      visualSignature: { type: String, default: '' },
      keywords: [{ type: String }],
      source: { type: String, enum: ['gemini', 'fallback', 'seeded'], default: 'fallback' },
      analyzedAt: { type: Date },
    },
  },
  { timestamps: true }
);

foundItemSchema.index({ category: 1, status: 1 });
foundItemSchema.index({ finder: 1, createdAt: -1 });
foundItemSchema.index({ dateFound: -1 });
foundItemSchema.index({ title: 'text', description: 'text', brand: 'text', color: 'text' });

export const FoundItem = mongoose.model('FoundItem', foundItemSchema);
