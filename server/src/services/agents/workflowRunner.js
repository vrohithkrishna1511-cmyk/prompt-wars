import { executeAgentStep } from './orchestrator.js';
import { runReportAnalysisAgent } from './reportAnalysisAgent.js';
import { runImageAnalysisAgent } from './imageAnalysisAgent.js';
import { runMatchmakingAgentForLost, runMatchmakingAgentForFound } from './matchmakingAgent.js';
import { runNotificationAgent } from './notificationAgent.js';

export async function triggerLostItemWorkflow(lostItem) {
  // 1. Report Analysis Agent
  const reportRes = await executeAgentStep({
    agentName: 'Report Analysis Agent',
    task: `Analyze lost report "${lostItem.title}"`,
    relatedItemId: lostItem._id,
    fn: () => runReportAnalysisAgent(lostItem, 'lost'),
  });

  // 2. Image Analysis Agent
  const imageRes = await executeAgentStep({
    agentName: 'Image Analysis Agent',
    task: `Extract visual signature for "${lostItem.title}"`,
    relatedItemId: lostItem._id,
    fn: () => runImageAnalysisAgent(lostItem),
  });

  lostItem.aiAnalysis = {
    ...reportRes.analysis,
    ...imageRes.visualData,
  };
  await lostItem.save();

  // 3. Matchmaking Agent
  const matchRes = await executeAgentStep({
    agentName: 'Matchmaking Agent',
    task: `Scan found items for "${lostItem.title}"`,
    relatedItemId: lostItem._id,
    fn: () => runMatchmakingAgentForLost(lostItem),
  });

  // 4. Notification Agent if any matches >= 45%
  const topMatches = (matchRes.matches || []).filter((m) => m.confidenceScore >= 45);
  if (topMatches.length > 0) {
    const best = topMatches.sort((a, b) => b.confidenceScore - a.confidenceScore)[0];
    await executeAgentStep({
      agentName: 'Notification Agent',
      task: `Notify owner of ${topMatches.length} potential match(es)`,
      relatedItemId: lostItem._id,
      relatedMatchId: best._id,
      fn: () =>
        runNotificationAgent({
          userId: lostItem.reporter,
          type: 'match_found',
          title: `Potential Match Found (${best.confidenceScore}%)`,
          message: `RE:CLAIM AI found ${topMatches.length} candidate match(es) for "${lostItem.title}". Review and verify ownership to continue.`,
          link: '/dashboard/matches',
          metadata: { matchId: best._id, lostItemId: lostItem._id },
        }),
    });
  }

  return matchRes.matches || [];
}

export async function triggerFoundItemWorkflow(foundItem) {
  const reportRes = await executeAgentStep({
    agentName: 'Report Analysis Agent',
    task: `Analyze found submission "${foundItem.title}"`,
    relatedItemId: foundItem._id,
    fn: () => runReportAnalysisAgent(foundItem, 'found'),
  });

  const imageRes = await executeAgentStep({
    agentName: 'Image Analysis Agent',
    task: `Extract visual signature for "${foundItem.title}"`,
    relatedItemId: foundItem._id,
    fn: () => runImageAnalysisAgent(foundItem),
  });

  foundItem.aiAnalysis = {
    ...reportRes.analysis,
    ...imageRes.visualData,
  };
  await foundItem.save();

  const matchRes = await executeAgentStep({
    agentName: 'Matchmaking Agent',
    task: `Compare "${foundItem.title}" against open lost reports`,
    relatedItemId: foundItem._id,
    fn: () => runMatchmakingAgentForFound(foundItem),
  });

  const topMatches = (matchRes.matches || []).filter((m) => m.confidenceScore >= 45);
  for (const m of topMatches.slice(0, 3)) {
    const populated = await m.populate('lostItem');
    if (populated.lostItem?.reporter) {
      await executeAgentStep({
        agentName: 'Notification Agent',
        task: `Alert lost-item reporter about "${foundItem.title}"`,
        relatedItemId: foundItem._id,
        relatedMatchId: m._id,
        fn: () =>
          runNotificationAgent({
            userId: populated.lostItem.reporter,
            type: 'match_found',
            title: `New Found Item Matches "${populated.lostItem.title}"`,
            message: `A newly submitted found item scored ${m.confidenceScore}% match confidence. Inspect the comparison now.`,
            link: '/dashboard/matches',
            metadata: { matchId: m._id },
          }),
      });
    }
  }

  return matchRes.matches || [];
}
