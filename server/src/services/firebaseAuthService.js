import { env } from '../config/env.js';
import {
  getAdminAuth,
  getFirebaseAdminStatus,
  getFirestoreDb,
} from '../config/firebaseAdmin.js';

export class AuthVerificationError extends Error {
  constructor(message, statusCode = 401, code = 'AUTH_ERROR') {
    super(message);
    this.name = 'AuthVerificationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isFirebaseAuthConfigured() {
  const adminStatus = getFirebaseAdminStatus();
  return adminStatus.initialized || Boolean(env.firebaseApiKey && env.firebaseApiKey.trim().length > 10);
}

/**
 * Verifies a Firebase ID token.
 * 1. Uses Firebase Admin SDK (`adminAuth.verifyIdToken`) when service account credentials are configured.
 * 2. Falls back to Google Identity Toolkit `accounts:lookup` with Firebase Web API key if Admin credentials are not set yet.
 */
export async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== 'string' || !idToken.trim()) {
    throw new AuthVerificationError('Firebase ID token is required.', 400, 'MISSING_ID_TOKEN');
  }

  const adminAuth = getAdminAuth();
  if (adminAuth) {
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      if (!decoded.email) {
        throw new AuthVerificationError(
          'Google / Firebase account did not provide an email address.',
          400,
          'MISSING_EMAIL'
        );
      }
      return {
        uid: decoded.uid,
        email: decoded.email.toLowerCase(),
        name: decoded.name || decoded.email.split('@')[0],
        avatar: decoded.picture || '',
        emailVerified: Boolean(decoded.email_verified),
        verifiedBy: 'firebase-admin-sdk',
      };
    } catch (err) {
      if (err instanceof AuthVerificationError) throw err;
      throw new AuthVerificationError(
        `Firebase Admin token verification failed: ${err.message}`,
        401,
        err.code || 'INVALID_FIREBASE_TOKEN'
      );
    }
  }

  // Fallback to Firebase Identity Toolkit REST verification using Web API Key
  if (!env.firebaseApiKey || env.firebaseApiKey.trim().length < 10) {
    const adminStatus = getFirebaseAdminStatus();
    throw new AuthVerificationError(
      `Firebase authentication is not configured on the server. Missing: ${
        adminStatus.missingVars.join(', ') || 'VITE_FIREBASE_API_KEY'
      }`,
      500,
      'FIREBASE_NOT_CONFIGURED'
    );
  }

  const endpoint = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
    env.firebaseApiKey
  )}`;

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
  } catch (networkErr) {
    throw new AuthVerificationError(
      `Failed to reach Google Identity Toolkit: ${networkErr.message}`,
      502,
      'IDENTITY_TOOLKIT_UNREACHABLE'
    );
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok || !Array.isArray(payload.users) || payload.users.length === 0) {
    const rawCode = payload?.error?.message || 'INVALID_ID_TOKEN';
    const isConfigErr = rawCode.includes('API_KEY') || rawCode.includes('PROJECT');
    throw new AuthVerificationError(
      `Firebase ID token verification failed (${rawCode}).`,
      isConfigErr ? 500 : 401,
      rawCode
    );
  }

  const fbUser = payload.users[0];
  if (!fbUser.email) {
    throw new AuthVerificationError(
      'Google / Firebase account did not provide an email address.',
      400,
      'MISSING_EMAIL'
    );
  }

  return {
    uid: fbUser.localId,
    email: fbUser.email.toLowerCase(),
    name: fbUser.displayName || fbUser.email.split('@')[0],
    avatar: fbUser.photoUrl || '',
    emailVerified: Boolean(fbUser.emailVerified),
    verifiedBy: 'identity-toolkit-web-key',
  };
}

/**
 * Creates or updates the user's profile document in Cloud Firestore when Firebase Admin + Firestore are initialized.
 */
export async function syncFirestoreUserProfile(user) {
  const db = getFirestoreDb();
  if (!db) {
    const status = getFirebaseAdminStatus();
    return {
      synced: false,
      reason: status.error || 'Firestore not initialized (missing Service Account credentials)',
    };
  }

  try {
    const docId = user.firebaseUid || user._id.toString();
    const ref = db.collection('users').doc(docId);
    const snap = await ref.get();
    const nowIso = new Date().toISOString();

    const profileData = {
      uid: docId,
      mongoId: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department || 'General Campus',
      avatar: user.avatar || '',
      authProvider: user.authProvider || 'google',
      updatedAt: nowIso,
    };

    if (!snap.exists) {
      await ref.set({ ...profileData, createdAt: nowIso });
    } else {
      await ref.set(profileData, { merge: true });
    }
    return { synced: true, docId };
  } catch (err) {
    console.error('[Firestore Profile Sync Error]', err);
    return { synced: false, reason: err.message };
  }
}
