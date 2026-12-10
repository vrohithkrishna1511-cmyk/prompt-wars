import express from 'express';
import { Match } from '../models/Match.js';
import { LostItem } from '../models/LostItem.js';
import { protect } from '../middleware/auth.js';
import { sanitizeFoundItemForPublic, sanitizeLostItemForPublic } from '../utils/privacy.js';
import { executeAgentStep } from '../services/agents/orchestrator.js';
import { runMatchmakingAgentForLost } from '../services/agents/matchmakingAgent.js';

const router = express.Router();

function formatMatchForUser(match, user) {
  const obj = match.toObject ? match.toObject() : { ...match };
  if (obj.lostItem) {
    obj.lostItem = sanitizeLostItemForPublic(obj.lostItem, user);
  }
  if (obj.foundItem) {
    obj.foundItem = sanitizeFoundItemForPublic(obj.foundItem, user);
  }
  return obj;
}

router.get('/', protect, async (req, res, next) => {
  try {
    const { level, status, mine } = req.query;
    const filter = {};
    if (level && level !== 'All') filter.confidenceLevel = level;
    if (status && status !== 'All') filter.status = status;

    let matches = await Match.find(filter)
      .populate({
        path: 'lostItem',
        populate: { path: 'reporter', select: 'name role department' },
      })
      .populate({
        path: 'foundItem',
        populate: { path: 'finder', select: 'name role department' },
      })
      .sort({ confidenceScore: -1, createdAt: -1 })
      .limit(60);

    if (mine === 'true' && req.user.role !== 'admin') {
      const uid = req.user._id.toString();
      matches = matches.filter(
        (m) =>
          m.lostItem?.reporter?._id?.toString() === uid ||
          m.foundItem?.finder?._id?.toString() === uid
      );
    }

    res.json({
      matches: matches.map((m) => formatMatchForUser(m, req.user)),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', protect, async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id)
      .populate({
        path: 'lostItem',
        populate: { path: 'reporter', select: 'name role department' },
      })
      .populate({
        path: 'foundItem',
        populate: { path: 'finder', select: 'name role department' },
      });
    if (!match) return res.status(404).json({ message: 'Match not found.' });
    res.json({ match: formatMatchForUser(match, req.user) });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reject', protect, async (req, res, next) => {
  try {
    const match = await Match.findById(req.params.id);
    if (!match) return res.status(404).json({ message: 'Match not found.' });
    match.status = 'rejected';
    match.rejectedBy = req.user._id;
    match.rejectionReason = req.body.reason || 'Marked as not a match by user';
    await match.save();
    res.json({ match });
  } catch (err) {
    next(err);
  }
});

router.post('/recompute', protect, async (req, res, next) => {
  try {
    const openLost = await LostItem.find({
      status: { $in: ['open', 'matched'] },
      isFlagged: false,
    }).limit(15);

    let totalGenerated = 0;
    for (const lost of openLost) {
      const result = await executeAgentStep({
        agentName: 'Matchmaking Agent',
        task: `Re-scan matches for "${lost.title}"`,
        relatedItemId: lost._id,
        fn: () => runMatchmakingAgentForLost(lost),
      });
      totalGenerated += (result.matches || []).length;
    }

    res.json({ message: 'AI Matchmaking scan completed.', matchesEvaluated: totalGenerated });
  } catch (err) {
    next(err);
  }
});

export default router;
