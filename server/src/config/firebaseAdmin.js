import { initializeApp, getApps, getApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { env } from './env.js';

let adminApp = null;
let adminAuth = null;
let firestoreDb = null;
let initStatus = {
  initialized: false,
  firestoreReady: false,
  missingVars: [],
  error: null,
};

function initFirebaseAdminOnce() {
  if (adminApp) return;

  const missing = [];
  if (!env.firebaseProjectId) missing.push('FIREBASE_PROJECT_ID');
  if (!env.firebaseClientEmail) missing.push('FIREBASE_CLIENT_EMAIL');
  if (!env.firebasePrivateKey) missing.push('FIREBASE_PRIVATE_KEY');

  if (missing.length > 0) {
    initStatus = {
      initialized: false,
      firestoreReady: false,
      missingVars: missing,
      error: `Missing service account env vars: ${missing.join(', ')}`,
    };
    return;
  }

  if (!env.firebasePrivateKey.includes('BEGIN PRIVATE KEY')) {
    initStatus = {
      initialized: false,
      firestoreReady: false,
      missingVars: [],
      error: 'FIREBASE_PRIVATE_KEY is malformed (missing BEGIN PRIVATE KEY header).',
    };
    return;
  }

  try {
    adminApp = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert({
            projectId: env.firebaseProjectId,
            clientEmail: env.firebaseClientEmail,
            privateKey: env.firebasePrivateKey,
          }),
          projectId: env.firebaseProjectId,
        });

    adminAuth = getAuth(adminApp);
    firestoreDb = getFirestore(adminApp);
    try {
      firestoreDb.settings({ ignoreUndefinedProperties: true });
    } catch {
      // settings() can only be called once on hot-reload; ignore if already set
    }

    initStatus = {
      initialized: true,
      firestoreReady: true,
      missingVars: [],
      error: null,
    };
    console.log(`Firebase Admin SDK & Firestore initialized for project: ${env.firebaseProjectId}`);
  } catch (err) {
    initStatus = {
      initialized: false,
      firestoreReady: false,
      missingVars: [],
      error: err.message,
    };
    console.error('[Firebase Admin Init Error]', err);
  }
}

initFirebaseAdminOnce();

export function getFirebaseAdminStatus() {
  return initStatus;
}

export function getAdminAuth() {
  return adminAuth;
}

export function getFirestoreDb() {
  return firestoreDb;
}
