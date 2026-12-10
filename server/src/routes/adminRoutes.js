import express from 'express';
import { User } from '../models/User.js';
import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Match } from '../models/Match.js';
import { VerificationSession } from '../models/VerificationSession.js';
import { RecoveryCase, RECOVERY_STAGES } from '../models/RecoveryCase.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalLost,
      totalFound,
      pendingMatches,
      pendingVerification,
      recoveredItems,
      flaggedLost,
      flaggedFound,
      flaggedSessions,
    ] = await Promise.all([
      User.countDocuments(),
      LostItem.countDocuments(),
      FoundItem.countDocuments(),
      Match.countDocuments({ status: 'pending' }),
      VerificationSession.countDocuments({ status: { $in: ['under-review', 'flagged'] } }),
      RecoveryCase.countDocuments({ status: 'recovered' }),
      LostItem.countDocuments({ isFlagged: true }),
      FoundItem.countDocuments({ isFlagged: true }),
      VerificationSession.countDocuments({ status: 'flagged' }),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalLost,
        totalFound,
        pendingMatches,
        pendingVerification,
        recoveredItems,
        flaggedReports: flaggedLost + flaggedFound + flaggedSessions,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/reports', async (_req, res, next) => {
  try {
    const [lost, found, verifications, cases] = await Promise.all([
      LostItem.find().populate('reporter', 'name email role').sort({ createdAt: -1 }).limit(40),
      FoundItem.find().populate('finder', 'name email role').sort({ createdAt: -1 }).limit(40),
      VerificationSession.find()
        .populate('claimant', 'name email')
        .populate('finder', 'name email')
        .populate('lostItem', 'title')
        .populate('foundItem', 'title')
        .populate('questions')
        .sort({ createdAt: -1 })
        .limit(30),
      RecoveryCase.find()
        .populate('claimant', 'name email')
        .populate('finder', 'name email')
        .populate('lostItem', 'title')
        .populate('foundItem', 'title')
        .sort({ updatedAt: -1 })
        .limit(30),
    ]);

    res.json({ lost, found, verifications, cases });
  } catch (err) {
    next(err);
  }
});

router.patch('/reports/:type/:id/moderate', async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const { action, reason } = req.body; // 'approve' | 'flag' | 'reject'
    const Model = type === 'found' ? FoundItem : LostItem;
    const item = await Model.findById(id);
    if (!item) return res.status(404).json({ message: 'Report not found.' });

    if (action === 'flag') {
      item.isFlagged = true;
      item.flagReason = reason || 'Flagged by administrator for inspection';
      item.status = 'flagged';
    } else if (action === 'approve') {
      item.isFlagged = false;
      item.flagReason = '';
      item.status = type === 'found' ? 'available' : 'open';
    } else if (action === 'reject') {
      item.isFlagged = true;
      item.flagReason = reason || 'Rejected by administrator';
      item.status = type === 'found' ? 'archived' : 'closed';
    }
    await item.save();
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', async (req, res, next) => {
  try {
    const { role, isSuspended } = req.body;
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (role && ['student', 'finder', 'admin'].includes(role)) user.role = role;
    if (typeof isSuspended === 'boolean') user.isSuspended = isSuspended;
    await user.save();
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

router.post('/cases/:id/resolve', async (req, res, next) => {
  try {
    const { resolution } = req.body; // 'recovered' | 'disputed' | 'cancelled'
    const rc = await RecoveryCase.findById(req.params.id);
    if (!rc) return res.status(404).json({ message: 'Recovery case not found.' });

    if (resolution === 'recovered') {
      rc.status = 'recovered';
      rc.currentStageIndex = 6;
      rc.currentStage = RECOVERY_STAGES[6];
      rc.confirmations.adminConfirmed = true;
      rc.stageHistory.push({
        stage: RECOVERY_STAGES[6],
        actor: `Admin (${req.user.name})`,
        note: req.body.note || 'Marked recovered by administrator.',
      });
      await Promise.all([
        LostItem.findByIdAndUpdate(rc.lostItem, { status: 'recovered' }),
        FoundItem.findByIdAndUpdate(rc.foundItem, { status: 'recovered' }),
        Match.findByIdAndUpdate(rc.match, { status: 'recovered' }),
      ]);
    } else if (resolution === 'disputed' || resolution === 'cancelled') {
      rc.status = resolution;
    }
    await rc.save();
    res.json({ recoveryCase: rc });
  } catch (err) {
    next(err);
  }
});

export default router;
