export type UserRole = 'student' | 'finder' | 'admin';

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
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  campusId?: string;
  phone?: string;
  avatar?: string;
  bio?: string;
  isVerified?: boolean;
  isSuspended?: boolean;
  notificationPreferences?: {
    emailAlerts: boolean;
    inAppAlerts: boolean;
    matchThreshold: number;
  };
  createdAt?: string;
}

export interface ItemLocation {
  name: string;
  building?: string;
  coordinates: {
    lat: number;
    lng: number;
  };
}

export interface AiAnalysis {
  structuredSummary?: string;
  extractedAttributes?: string[];
  detectedColors?: string[];
  detectedBrand?: string;
  visualSignature?: string;
  keywords?: string[];
  source?: 'gemini' | 'fallback' | 'seeded';
  analyzedAt?: string;
}

export interface ItemReport {
  _id: string;
  itemType?: 'lost' | 'found';
  reporter?: User;
  finder?: User;
  title: string;
  category: ItemCategory;
  description: string;
  brand?: string;
  color?: string;
  distinguishingFeatures?: string;
  dateLost?: string;
  dateFound?: string;
  approximateTime?: string;
  location: ItemLocation;
  storageLocation?: string;
  images: string[];
  contactPreference?: string;
  isAnonymous?: boolean;
  status: string;
  isFlagged?: boolean;
  flagReason?: string;
  aiAnalysis?: AiAnalysis;
  createdAt: string;
}

export interface MatchItem {
  _id: string;
  lostItem: ItemReport;
  foundItem: ItemReport;
  confidenceScore: number;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  scoreBreakdown: {
    imageSimilarity: number;
    descriptionSimilarity: number;
    attributeMatch: number;
    locationProximity: number;
    timeProximity: number;
  };
  distanceMeters: number;
  timeDifferenceHours: number;
  matchingReasons: string[];
  differences: string[];
  aiExplanation: string;
  recommendedAction: string;
  engineSource: 'gemini-ai' | 'fallback-deterministic' | 'demo-precomputed';
  status: 'pending' | 'verifying' | 'verified' | 'rejected' | 'recovered';
  disclaimer?: string;
  createdAt: string;
}

export interface VerificationQuestion {
  _id: string;
  prompt: string;
  category: string;
  hint?: string;
  claimantAnswer?: string;
  aiEvaluationScore?: number | null;
  aiEvaluationNote?: string;
  referenceAnswer?: string;
}

export interface VerificationSession {
  _id: string;
  match: string;
  lostItem: ItemReport;
  foundItem: ItemReport;
  claimant: User;
  finder: User;
  questions: VerificationQuestion[];
  status: 'awaiting-answers' | 'under-review' | 'approved' | 'rejected' | 'flagged';
  overallConfidence: number | null;
  aiAssessment: string;
  suspiciousFlags: string[];
  engineSource: string;
  reviewerNotes?: string;
  createdAt: string;
}

export interface RecoveryCase {
  _id: string;
  match: { _id: string; confidenceScore: number; confidenceLevel: string };
  lostItem: ItemReport;
  foundItem: ItemReport;
  claimant: User;
  finder: User;
  currentStageIndex: number;
  currentStage: string;
  stageHistory: {
    stage: string;
    completedAt: string;
    actor: string;
    note: string;
  }[];
  collectionDetails: {
    pickupPoint: string;
    scheduledTime?: string;
    handoverCode: string;
    notes?: string;
  };
  confirmations: {
    claimantConfirmed: boolean;
    finderConfirmed: boolean;
    adminConfirmed: boolean;
  };
  status: 'active' | 'disputed' | 'recovered' | 'cancelled';
  coordinatorSuggestion?: string;
  updatedAt: string;
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}

export interface Conversation {
  _id: string;
  participants: User[];
  subject: string;
  messages: {
    _id: string;
    sender: User;
    senderRole: string;
    content: string;
    createdAt: string;
  }[];
  lastMessageAt: string;
}

export interface AgentSummary {
  agentName: string;
  latestTask: string;
  status: 'queued' | 'processing' | 'completed' | 'retrying' | 'failed';
  progress: number;
  lastActivity: string;
  engineSource: string;
  errorMessage?: string;
  retryCount: number;
  totalCompleted: number;
  totalErrors: number;
}

export interface AgentActivity {
  _id: string;
  agentName: string;
  task: string;
  status: string;
  progress: number;
  engineSource: string;
  details: string;
  errorMessage?: string;
  durationMs: number;
  createdAt: string;
}
