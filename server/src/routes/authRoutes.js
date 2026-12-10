import express from 'express';
import crypto from 'crypto';
import { User } from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import {
  AuthVerificationError,
  isFirebaseAuthConfigured,
  syncFirestoreUserProfile,
  verifyFirebaseIdToken,
} from '../services/firebaseAuthService.js';
import { getFirebaseAdminStatus } from '../config/firebaseAdmin.js';

const router = express.Router();

function serializeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider,
    department: user.department,
    campusId: user.campusId,
    phone: user.phone,
    avatar: user.avatar,
    bio: user.bio,
    isVerified: user.isVerified,
    notificationPreferences: user.notificationPreferences,
    createdAt: user.createdAt,
  };
}

router.get('/providers', (_req, res) => {
  res.json({
    googleEnabled: isFirebaseAuthConfigured(),
    firebaseAdmin: getFirebaseAdminStatus(),
  });
});

router.post('/google', async (req, res, next) => {
  try {
    const { idToken, role, department } = req.body || {};
    const verified = await verifyFirebaseIdToken(idToken);

    let user = await User.findOne({
      $or: [{ firebaseUid: verified.uid }, { email: verified.email }],
    });

    if (!user) {
      const safeRole = ['student', 'finder'].includes(role) ? role : 'student';
      user = await User.create({
        name: verified.name,
        email: verified.email,
        firebaseUid: verified.uid,
        authProvider: 'google',
        role: safeRole,
        department: department || 'General Campus',
        avatar: verified.avatar,
        isVerified: verified.emailVerified,
      });
    } else {
      if (user.isSuspended) {
        return res.status(403).json({ message: 'This account is suspended. Contact an administrator.' });
      }
      if (!user.firebaseUid) user.firebaseUid = verified.uid;
      if (!user.avatar && verified.avatar) user.avatar = verified.avatar;
      if (user.authProvider === 'local') user.authProvider = 'google';
      await user.save();
    }

    const firestoreResult = await syncFirestoreUserProfile(user);
    const token = signToken(user);
    res.json({
      token,
      user: serializeUser(user),
      verifiedBy: verified.verifiedBy,
      firestoreSynced: firestoreResult.synced,
    });
  } catch (err) {
    if (err instanceof AuthVerificationError) {
      return res.status(err.statusCode).json({
        message: err.message,
        code: err.code,
      });
    }
    next(err);
  }
});

router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password, role, department, campusId, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const safeRole = ['student', 'finder'].includes(role) ? role : 'student';
    const user = await User.create({
      name,
      email,
      password,
      authProvider: 'local',
      role: safeRole,
      department: department || 'General Campus',
      campusId: campusId || '',
      phone: phone || '',
    });
    const token = signToken(user);
    res.status(201).json({ token, user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (!user.password && user.authProvider === 'google') {
      return res.status(400).json({
        message: 'This account uses Google Sign-In. Please click "Continue with Google".',
      });
    }
    if (user.isSuspended) {
      return res.status(403).json({ message: 'This account is suspended. Contact an administrator.' });
    }
    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const token = signToken(user);
    res.json({ token, user: serializeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required.' });
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.json({
        message: 'If an account matches that email, a password reset code has been generated.',
      });
    }
    const resetToken = crypto.randomBytes(3).toString('hex').toUpperCase();
    user.resetToken = resetToken;
    user.resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    res.json({
      message: 'Reset code generated (valid 15 minutes).',
      demoResetCode: resetToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, code, newPassword } = req.body;
    if (!email || !code || !newPassword) {
      return res.status(400).json({ message: 'Email, reset code, and new password are required.' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+resetToken +resetTokenExpiry +password'
    );
    if (
      !user ||
      !user.resetToken ||
      user.resetToken !== code.trim().toUpperCase() ||
      user.resetTokenExpiry < new Date()
    ) {
      return res.status(400).json({ message: 'Invalid or expired reset code.' });
    }
    user.password = newPassword;
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();
    res.json({ message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', protect, async (req, res) => {
  res.json({ user: serializeUser(req.user) });
});

router.patch('/profile', protect, async (req, res, next) => {
  try {
    const allowed = ['name', 'department', 'campusId', 'phone', 'bio', 'notificationPreferences', 'avatar'];
    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field];
      }
    }
    await req.user.save();
    res.json({ user: serializeUser(req.user) });
  } catch (err) {
    next(err);
  }
});

export default router;
