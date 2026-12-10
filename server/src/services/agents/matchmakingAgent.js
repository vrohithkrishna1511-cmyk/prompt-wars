import { LostItem } from '../../models/LostItem.js';
import { FoundItem } from '../../models/FoundItem.js';
import { Match } from '../../models/Match.js';
import { scoreCandidatePair } from '../matchingEngine.js';

export async function runMatchmakingAgentForLost(lostItem) {
  const candidates = await FoundItem.find({
    status: { $in: ['available', 'matched'] },
    isFlagged: false,
  }).limit(30);

  const createdOrUpdated = [];
  for (const found of candidates) {
    // Only score same category or closely plausible candidates with >= 30 score
    if (found.category !== lostItem.category) continue;
    const scored = await scoreCandidatePair(lostItem, found);
    if (scored.confidenceScore < 32) continue;

    const match = await Match.findOneAndUpdate(
      { lostItem: lostItem._id, foundItem: found._id },
      {
        $set: {
          confidenceScore: scored.confidenceScore,
          confidenceLevel: scored.confidenceLevel,
          scoreBreakdown: scored.scoreBreakdown,
          distanceMeters: scored.distanceMeters,
          timeDifferenceHours: scored.timeDifferenceHours,
          matchingReasons: scored.matchingReasons,
          differences: scored.differences,
          aiExplanation: scored.aiExplanation,
          recommendedAction: scored.recommendedAction,
          engineSource: scored.engineSource,
        },
        $setOnInsert: { status: 'pending' },
      },
      { upsert: true, new: true }
    );
    createdOrUpdated.push(match);
  }

  if (createdOrUpdated.length > 0 && lostItem.status === 'open') {
    lostItem.status = 'matched';
    await lostItem.save();
  }

  return {
    engineSource: createdOrUpdated[0]?.engineSource || 'fallback-deterministic',
    summary: `Evaluated ${candidates.length} found items; produced ${createdOrUpdated.length} potential match(es)`,
    matches: createdOrUpdated,
  };
}

export async function runMatchmakingAgentForFound(foundItem) {
  const candidates = await LostItem.find({
    status: { $in: ['open', 'matched'] },
    isFlagged: false,
  }).limit(30);

  const createdOrUpdated = [];
  for (const lost of candidates) {
    if (lost.category !== foundItem.category) continue;
    const scored = await scoreCandidatePair(lost, foundItem);
    if (scored.confidenceScore < 32) continue;

    const match = await Match.findOneAndUpdate(
      { lostItem: lost._id, foundItem: foundItem._id },
      {
        $set: {
          confidenceScore: scored.confidenceScore,
          confidenceLevel: scored.confidenceLevel,
          scoreBreakdown: scored.scoreBreakdown,
          distanceMeters: scored.distanceMeters,
          timeDifferenceHours: scored.timeDifferenceHours,
          matchingReasons: scored.matchingReasons,
          differences: scored.differences,
          aiExplanation: scored.aiExplanation,
          recommendedAction: scored.recommendedAction,
          engineSource: scored.engineSource,
        },
        $setOnInsert: { status: 'pending' },
      },
      { upsert: true, new: true }
    );
    createdOrUpdated.push(match);
  }

  if (createdOrUpdated.length > 0 && foundItem.status === 'available') {
    foundItem.status = 'matched';
    await foundItem.save();
  }

  return {
    engineSource: createdOrUpdated[0]?.engineSource || 'fallback-deterministic',
    summary: `Evaluated ${candidates.length} lost reports; produced ${createdOrUpdated.length} potential match(es)`,
    matches: createdOrUpdated,
  };
}
