import express from 'express';
import { AgentActivity } from '../models/AgentActivity.js';
import { LostItem } from '../models/LostItem.js';
import { protect } from '../middleware/auth.js';
import { isGeminiConfigured } from '../services/geminiService.js';
import { executeAgentStep } from '../services/agents/orchestrator.js';
import { runMatchmakingAgentForLost } from '../services/agents/matchmakingAgent.js';

const router = express.Router();

const AGENT_NAMES = [
  'Report Analysis Agent',
  'Image Analysis Agent',
  'Matchmaking Agent',
  'Verification Agent',
  'Notification Agent',
  'Recovery Coordinator Agent',
];

router.get('/activities', protect, async (req, res, next) => {
  try {
    const activities = await AgentActivity.find().sort({ createdAt: -1 }).limit(40);
    const summary = await Promise.all(
      AGENT_NAMES.map(async (name) => {
        const latest = await AgentActivity.findOne({ agentName: name }).sort({ createdAt: -1 });
        const totalCompleted = await AgentActivity.countDocuments({
          agentName: name,
          status: 'completed',
        });
        const totalErrors = await AgentActivity.countDocuments({
          agentName: name,
          status: { $in: ['failed', 'retrying'] },
        });
        return {
          agentName: name,
          latestTask: latest?.task || 'Idle — monitoring event queue',
          status: latest?.status || 'completed',
          progress: latest?.progress ?? 100,
          lastActivity: latest?.createdAt || new Date(),
          engineSource: latest?.engineSource || 'fallback-deterministic',
          errorMessage: latest?.errorMessage || '',
          retryCount: latest?.retryCount || 0,
          totalCompleted,
          totalErrors,
        };
      })
    );

    res.json({
      geminiEnabled: isGeminiConfigured(),
      agents: summary,
      activities,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/run-scan', protect, async (_req, res, next) => {
  try {
    const latestLost = await LostItem.find({ status: { $in: ['open', 'matched'] } })
      .sort({ createdAt: -1 })
      .limit(5);

    let matchesFound = 0;
    for (const item of latestLost) {
      const resMatch = await executeAgentStep({
        agentName: 'Matchmaking Agent',
        task: `Autonomous sweep for "${item.title}"`,
        relatedItemId: item._id,
        fn: () => runMatchmakingAgentForLost(item),
      });
      matchesFound += (resMatch.matches || []).length;
    }

    res.json({ message: 'Agentic scan completed.', scannedItems: latestLost.length, matchesFound });
  } catch (err) {
    next(err);
  }
});

export default router;
