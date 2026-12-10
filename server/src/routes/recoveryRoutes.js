import express from 'express';
import { RecoveryCase, RECOVERY_STAGES } from '../models/RecoveryCase.js';
import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { Match } from '../models/Match.js';
import { protect } from '../middleware/auth.js';
import { executeAgentStep } from '../services/agents/orchestrator.js';
import { runRecoveryCoordinatorAgent } from '../services/agents/recoveryCoordinatorAgent.js';
import { runNotificationAgent } from '../services/agents/notificationAgent.js';

const router = express.Router();

router.get('/', protect, async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ claimant: req.user._id }, { finder: req.user._id }] };

    const cases = await RecoveryCase.find(filter)
      .populate('lostItem', 'title category images location')
      .populate('foundItem', 'title category images location storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('match', 'confidenceScore confidenceLevel')
      .sort({ updatedAt: -1 });

    res.json({ cases, stages: RECOVERY_STAGES });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/schedule', protect, async (req, res, next) => {
  try {
    const { pickupPoint, scheduledTime, notes } = req.body;
    const rc = await RecoveryCase.findById(req.params.id);
    if (!rc) return res.status(404).json({ message: 'Recovery case not found.' });

    const allowed =
      req.user.role === 'admin' ||
      rc.claimant.toString() === req.user._id.toString() ||
      rc.finder.toString() === req.user._id.toString();
    if (!allowed) return res.status(403).json({ message: 'Access denied.' });

    rc.collectionDetails = {
      pickupPoint: pickupPoint || rc.collectionDetails?.pickupPoint || 'Central Security Desk',
      scheduledTime: scheduledTime ? new Date(scheduledTime) : new Date(Date.now() + 86400000),
      handoverCode: rc.collectionDetails?.handoverCode || `RC-${Math.floor(100000 + Math.random() * 900000)}`,
      notes: notes || '',
    };

    if (rc.currentStageIndex < 5) {
      rc.currentStageIndex = 5;
      rc.currentStage = RECOVERY_STAGES[5]; // Collection Scheduled
      rc.stageHistory.push({
        stage: RECOVERY_STAGES[5],
        actor: req.user.name,
        note: `Scheduled at ${rc.collectionDetails.pickupPoint}`,
      });
    }
    await rc.save();

    const foundItem = await FoundItem.findById(rc.foundItem);
    await executeAgentStep({
      agentName: 'Recovery Coordinator Agent',
      task: `Coordinate pickup at ${rc.collectionDetails.pickupPoint}`,
      relatedMatchId: rc.match,
      fn: () => runRecoveryCoordinatorAgent(rc, foundItem),
    });

    const otherUserId =
      rc.claimant.toString() === req.user._id.toString() ? rc.finder : rc.claimant;
    await executeAgentStep({
      agentName: 'Notification Agent',
      task: 'Notify party of scheduled collection',
      relatedMatchId: rc.match,
      fn: () =>
        runNotificationAgent({
          userId: otherUserId,
          type: 'recovery_status',
          title: 'Item Collection Scheduled',
          message: `Collection arranged at ${rc.collectionDetails.pickupPoint}. Handover code: ${rc.collectionDetails.handoverCode}.`,
          link: '/dashboard/my-reports',
          metadata: { caseId: rc._id },
        }),
    });

    const populated = await RecoveryCase.findById(rc._id)
      .populate('lostItem', 'title category images location')
      .populate('foundItem', 'title category images location storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('match', 'confidenceScore confidenceLevel');

    res.json({ recoveryCase: populated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/confirm', protect, async (req, res, next) => {
  try {
    const rc = await RecoveryCase.findById(req.params.id);
    if (!rc) return res.status(404).json({ message: 'Recovery case not found.' });

    const uid = req.user._id.toString();
    if (rc.claimant.toString() === uid) rc.confirmations.claimantConfirmed = true;
    if (rc.finder.toString() === uid) rc.confirmations.finderConfirmed = true;
    if (req.user.role === 'admin') rc.confirmations.adminConfirmed = true;

    const bothPartiesReady =
      rc.confirmations.claimantConfirmed &&
      (rc.confirmations.finderConfirmed || rc.confirmations.adminConfirmed);

    if (bothPartiesReady && rc.status !== 'recovered') {
      rc.currentStageIndex = 6;
      rc.currentStage = RECOVERY_STAGES[6]; // Item Successfully Recovered
      rc.status = 'recovered';
      rc.stageHistory.push({
        stage: RECOVERY_STAGES[6],
        actor: req.user.name,
        note: 'All required parties confirmed physical handover.',
      });

      await Promise.all([
        LostItem.findByIdAndUpdate(rc.lostItem, { status: 'recovered' }),
        FoundItem.findByIdAndUpdate(rc.foundItem, { status: 'recovered' }),
        Match.findByIdAndUpdate(rc.match, { status: 'recovered' }),
      ]);

      const foundItem = await FoundItem.findById(rc.foundItem);
      await executeAgentStep({
        agentName: 'Recovery Coordinator Agent',
        task: 'Close completed recovery case',
        relatedMatchId: rc.match,
        fn: () => runRecoveryCoordinatorAgent(rc, foundItem),
      });

      await Promise.all([
        runNotificationAgent({
          userId: rc.claimant,
          type: 'recovery_status',
          title: 'Item Successfully Recovered!',
          message: 'Handover confirmed by both parties. Your recovery case is now closed.',
          link: '/dashboard/my-reports',
        }),
        runNotificationAgent({
          userId: rc.finder,
          type: 'recovery_status',
          title: 'Item Handover Completed',
          message: 'Thank you for helping return a lost belonging via RE:CLAIM AI.',
          link: '/dashboard/my-reports',
        }),
      ]);
    } else {
      await rc.save();
    }

    const populated = await RecoveryCase.findById(rc._id)
      .populate('lostItem', 'title category images location')
      .populate('foundItem', 'title category images location storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('match', 'confidenceScore confidenceLevel');

    res.json({
      recoveryCase: populated,
      awaitingOtherParty: !bothPartiesReady,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
