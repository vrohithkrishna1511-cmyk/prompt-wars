import express from 'express';
import { Match } from '../models/Match.js';
import { LostItem } from '../models/LostItem.js';
import { FoundItem } from '../models/FoundItem.js';
import { VerificationSession } from '../models/VerificationSession.js';
import { VerificationQuestion } from '../models/VerificationQuestion.js';
import { RecoveryCase, RECOVERY_STAGES } from '../models/RecoveryCase.js';
import { protect } from '../middleware/auth.js';
import { executeAgentStep } from '../services/agents/orchestrator.js';
import {
  generateVerificationQuestionsForPair,
  evaluateVerificationAnswers,
} from '../services/agents/verificationAgent.js';
import { runNotificationAgent } from '../services/agents/notificationAgent.js';
import { runRecoveryCoordinatorAgent } from '../services/agents/recoveryCoordinatorAgent.js';

const router = express.Router();

function sanitizeSessionForViewer(session, viewer) {
  const obj = session.toObject ? session.toObject() : { ...session };
  const isAdminOrFinder =
    viewer.role === 'admin' ||
    (obj.finder?._id ? obj.finder._id.toString() : obj.finder?.toString()) === viewer._id.toString();

  // Never expose private reference answers to claimant!
  if (Array.isArray(obj.questions)) {
    obj.questions = obj.questions.map((q) => {
      const qObj = { ...q };
      if (!isAdminOrFinder) {
        delete qObj.referenceAnswer;
        delete qObj.expectedKeywords;
      }
      return qObj;
    });
  }
  return obj;
}

router.get('/', protect, async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { $or: [{ claimant: req.user._id }, { finder: req.user._id }] };

    const sessions = await VerificationSession.find(filter)
      .populate('lostItem', 'title category images location dateLost')
      .populate('foundItem', 'title category images location dateFound storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('questions')
      .sort({ createdAt: -1 });

    res.json({ sessions: sessions.map((s) => sanitizeSessionForViewer(s, req.user)) });
  } catch (err) {
    next(err);
  }
});

router.post('/start', protect, async (req, res, next) => {
  try {
    const { matchId } = req.body;
    if (!matchId) return res.status(400).json({ message: 'matchId is required.' });

    const match = await Match.findById(matchId);
    if (!match) return res.status(404).json({ message: 'Match not found.' });

    const [lostItem, foundItem] = await Promise.all([
      LostItem.findById(match.lostItem).select('+privateVerificationDetails'),
      FoundItem.findById(match.foundItem).select('+privateInspectionNotes'),
    ]);

    if (!lostItem || !foundItem) {
      return res.status(404).json({ message: 'Linked items not found.' });
    }

    // Return existing open session for this match & claimant if present
    let existing = await VerificationSession.findOne({
      match: match._id,
      claimant: req.user._id,
    }).populate('questions');
    if (existing) {
      return res.json({ session: sanitizeSessionForViewer(existing, req.user) });
    }

    const genRes = await executeAgentStep({
      agentName: 'Verification Agent',
      task: `Generate ownership verification questions for "${foundItem.title}"`,
      relatedMatchId: match._id,
      fn: () => generateVerificationQuestionsForPair({ lostItem, foundItem }),
    });

    const session = await VerificationSession.create({
      match: match._id,
      lostItem: lostItem._id,
      foundItem: foundItem._id,
      claimant: req.user._id,
      finder: foundItem.finder,
      status: 'awaiting-answers',
      engineSource: genRes.engineSource,
    });

    const createdQuestions = await VerificationQuestion.insertMany(
      genRes.questions.map((q) => ({
        session: session._id,
        prompt: q.prompt,
        category: q.category || 'unseen-feature',
        hint: q.hint || '',
        referenceAnswer: q.referenceAnswer || '',
        expectedKeywords: q.expectedKeywords || [],
      }))
    );

    session.questions = createdQuestions.map((q) => q._id);
    await session.save();

    match.status = 'verifying';
    await match.save();

    // Ensure a RecoveryCase exists and advances to Ownership Verification
    let recoveryCase = await RecoveryCase.findOne({ match: match._id });
    if (!recoveryCase) {
      recoveryCase = await RecoveryCase.create({
        match: match._id,
        lostItem: lostItem._id,
        foundItem: foundItem._id,
        claimant: req.user._id,
        finder: foundItem.finder,
        currentStageIndex: 3,
        currentStage: RECOVERY_STAGES[3],
        stageHistory: [
          { stage: RECOVERY_STAGES[0], actor: 'Owner', note: 'Lost report submitted' },
          { stage: RECOVERY_STAGES[1], actor: 'Report & Image Agents', note: 'AI attributes extracted' },
          { stage: RECOVERY_STAGES[2], actor: 'Matchmaking Agent', note: `Match scored ${match.confidenceScore}%` },
          { stage: RECOVERY_STAGES[3], actor: 'Verification Agent', note: 'Dynamic questions generated' },
        ],
        collectionDetails: {
          pickupPoint: foundItem.storageLocation || 'Central Security & Lost Property Desk',
          handoverCode: `RC-${Math.floor(100000 + Math.random() * 900000)}`,
        },
      });
    } else if (recoveryCase.currentStageIndex < 3) {
      recoveryCase.currentStageIndex = 3;
      recoveryCase.currentStage = RECOVERY_STAGES[3];
      recoveryCase.stageHistory.push({
        stage: RECOVERY_STAGES[3],
        actor: 'Verification Agent',
        note: 'Ownership verification session initiated',
      });
      await recoveryCase.save();
    }

    await executeAgentStep({
      agentName: 'Recovery Coordinator Agent',
      task: `Initialize recovery workflow for "${foundItem.title}"`,
      relatedMatchId: match._id,
      fn: () => runRecoveryCoordinatorAgent(recoveryCase, foundItem),
    });

    const populated = await VerificationSession.findById(session._id)
      .populate('lostItem', 'title category images location dateLost')
      .populate('foundItem', 'title category images location dateFound storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('questions');

    res.status(201).json({ session: sanitizeSessionForViewer(populated, req.user) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/submit', protect, async (req, res, next) => {
  try {
    const { answers } = req.body; // [{ questionId, answer }]
    const session = await VerificationSession.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Verification session not found.' });
    if (session.claimant.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only the claimant can submit verification answers.' });
    }

    const questionsWithRefs = await VerificationQuestion.find({ session: session._id }).select(
      '+referenceAnswer +expectedKeywords'
    );

    const answerMap = new Map((answers || []).map((a) => [a.questionId, a.answer]));
    for (const q of questionsWithRefs) {
      const provided = answerMap.get(q._id.toString());
      if (provided !== undefined) {
        q.claimantAnswer = String(provided).trim();
      }
    }

    const [lostItem, foundItem] = await Promise.all([
      LostItem.findById(session.lostItem),
      FoundItem.findById(session.foundItem),
    ]);

    const evalRes = await executeAgentStep({
      agentName: 'Verification Agent',
      task: `Evaluate ownership answers for "${foundItem?.title || 'item'}"`,
      relatedMatchId: session.match,
      fn: () => evaluateVerificationAnswers({ questionsWithRefs, foundItem, lostItem }),
    });

    for (let i = 0; i < questionsWithRefs.length; i++) {
      const scored = evalRes.questionScores[i] || { score: 50, note: 'Reviewed' };
      questionsWithRefs[i].aiEvaluationScore = scored.score;
      questionsWithRefs[i].aiEvaluationNote = scored.note;
      await questionsWithRefs[i].save();
    }

    session.overallConfidence = evalRes.overallConfidence;
    session.aiAssessment = evalRes.aiAssessment;
    session.suspiciousFlags = evalRes.suspiciousFlags || [];
    session.engineSource = evalRes.engineSource;
    session.status = evalRes.suspiciousFlags?.length > 1 ? 'flagged' : 'under-review';
    session.submittedAt = new Date();
    await session.save();

    await executeAgentStep({
      agentName: 'Notification Agent',
      task: 'Notify finder/admin of completed verification submission',
      relatedMatchId: session.match,
      fn: () =>
        runNotificationAgent({
          userId: session.finder,
          type: 'verification_update',
          title: 'Verification Answers Submitted',
          message: `A claimant submitted verification answers (${evalRes.overallConfidence}% AI assessment). Please review before handover.`,
          link: '/dashboard/verification',
          metadata: { sessionId: session._id },
        }),
    });

    const populated = await VerificationSession.findById(session._id)
      .populate('lostItem', 'title category images location dateLost')
      .populate('foundItem', 'title category images location dateFound storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('questions');

    res.json({ session: sanitizeSessionForViewer(populated, req.user) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/review', protect, async (req, res, next) => {
  try {
    const { decision, notes } = req.body; // 'approved' | 'rejected'
    const session = await VerificationSession.findById(req.params.id);
    if (!session) return res.status(404).json({ message: 'Verification session not found.' });

    const isAuthorizedReviewer =
      req.user.role === 'admin' || session.finder.toString() === req.user._id.toString();
    if (!isAuthorizedReviewer) {
      return res.status(403).json({ message: 'Only an administrator or the authorized finder can approve/reject verification.' });
    }

    session.status = decision === 'approved' ? 'approved' : 'rejected';
    session.reviewerNotes = notes || '';
    session.reviewedBy = req.user._id;
    session.reviewedAt = new Date();
    await session.save();

    const match = await Match.findById(session.match);
    if (match) {
      match.status = decision === 'approved' ? 'verified' : 'rejected';
      await match.save();
    }

    const recoveryCase = await RecoveryCase.findOne({ match: session.match });
    if (recoveryCase && decision === 'approved') {
      recoveryCase.currentStageIndex = 4;
      recoveryCase.currentStage = RECOVERY_STAGES[4]; // Finder Confirmation
      recoveryCase.stageHistory.push({
        stage: RECOVERY_STAGES[4],
        actor: req.user.name,
        note: notes || 'Ownership verified and approved for collection scheduling.',
      });
      await recoveryCase.save();

      const foundItem = await FoundItem.findById(session.foundItem);
      await executeAgentStep({
        agentName: 'Recovery Coordinator Agent',
        task: 'Prepare handover schedule after verification approval',
        relatedMatchId: session.match,
        fn: () => runRecoveryCoordinatorAgent(recoveryCase, foundItem),
      });
    }

    await executeAgentStep({
      agentName: 'Notification Agent',
      task: `Send verification ${decision} update to claimant`,
      relatedMatchId: session.match,
      fn: () =>
        runNotificationAgent({
          userId: session.claimant,
          type: 'verification_update',
          title: decision === 'approved' ? 'Ownership Verification Approved' : 'Verification Not Approved',
          message:
            decision === 'approved'
              ? 'Your ownership verification was approved! Schedule your collection in the Recovery Tracker.'
              : `Your verification submission was declined. ${notes || ''}`,
          link: '/dashboard/matches',
          metadata: { sessionId: session._id },
        }),
    });

    const populated = await VerificationSession.findById(session._id)
      .populate('lostItem', 'title category images location dateLost')
      .populate('foundItem', 'title category images location dateFound storageLocation')
      .populate('claimant', 'name role department')
      .populate('finder', 'name role department')
      .populate('questions');

    res.json({ session: sanitizeSessionForViewer(populated, req.user) });
  } catch (err) {
    next(err);
  }
});

export default router;
