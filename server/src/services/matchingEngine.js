import { callGeminiJson, isGeminiConfigured } from './geminiService.js';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'was', 'were', 'from', 'have', 'has',
  'lost', 'found', 'item', 'near', 'around', 'black', 'inside', 'very', 'some', 'please',
  'into', 'onto', 'over', 'under', 'about', 'after', 'before', 'between', 'during',
]);

export function tokenize(text = '') {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function cosineTokenSimilarity(textA = '', textB = '') {
  const tokensA = tokenize(textA);
  const tokensB = tokenize(textB);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const freqA = new Map();
  const freqB = new Map();
  tokensA.forEach((t) => freqA.set(t, (freqA.get(t) || 0) + 1));
  tokensB.forEach((t) => freqB.set(t, (freqB.get(t) || 0) + 1));

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const [term, val] of freqA.entries()) {
    magA += val * val;
    if (freqB.has(term)) dot += val * freqB.get(term);
  }
  for (const val of freqB.values()) {
    magB += val * val;
  }

  if (!magA || !magB) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function jaccardSimilarity(arrA = [], arrB = []) {
  const setA = new Set(arrA.map((s) => String(s).toLowerCase().trim()).filter(Boolean));
  const setB = new Set(arrB.map((s) => String(s).toLowerCase().trim()).filter(Boolean));
  if (!setA.size || !setB.size) return 0;
  let intersection = 0;
  for (const item of setA) {
    if (setB.has(item)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function haversineMeters(lat1, lng1, lat2, lng2) {
  if ([lat1, lng1, lat2, lng2].some((v) => typeof v !== 'number' || Number.isNaN(v))) {
    return 1500;
  }
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function computeImageSimilarityFallback(lostItem, foundItem) {
  const lostVisualTokens = [
    ...(lostItem.aiAnalysis?.detectedColors || []),
    ...(lostItem.aiAnalysis?.extractedAttributes || []),
    lostItem.aiAnalysis?.detectedBrand || '',
    lostItem.aiAnalysis?.visualSignature || '',
    lostItem.color || '',
    lostItem.brand || '',
    lostItem.category || '',
  ].join(' ');

  const foundVisualTokens = [
    ...(foundItem.aiAnalysis?.detectedColors || []),
    ...(foundItem.aiAnalysis?.extractedAttributes || []),
    foundItem.aiAnalysis?.detectedBrand || '',
    foundItem.aiAnalysis?.visualSignature || '',
    foundItem.color || '',
    foundItem.brand || '',
    foundItem.category || '',
  ].join(' ');

  const hasBothImages = (lostItem.images?.length || 0) > 0 && (foundItem.images?.length || 0) > 0;
  const visualCosine = cosineTokenSimilarity(lostVisualTokens, foundVisualTokens);
  const base = Math.round(visualCosine * 100);
  if (hasBothImages) {
    return Math.min(98, Math.max(18, Math.round(base * 0.85 + 15)));
  }
  return Math.min(85, Math.max(15, Math.round(base * 0.75 + 10)));
}

function computeAttributeScore(lostItem, foundItem) {
  let score = 0;
  if (lostItem.category === foundItem.category) {
    score += 45;
  } else {
    return 10; // Category mismatch heavily caps attribute score
  }

  const brandA = (lostItem.brand || '').toLowerCase().trim();
  const brandB = (foundItem.brand || '').toLowerCase().trim();
  if (brandA && brandB) {
    if (brandA === brandB || brandA.includes(brandB) || brandB.includes(brandA)) {
      score += 25;
    }
  } else {
    score += 10;
  }

  const colorA = (lostItem.color || '').toLowerCase().trim();
  const colorB = (foundItem.color || '').toLowerCase().trim();
  if (colorA && colorB) {
    const colorOverlap = cosineTokenSimilarity(colorA, colorB);
    score += colorA === colorB ? 20 : Math.round(colorOverlap * 20);
  } else {
    score += 8;
  }

  const featOverlap = cosineTokenSimilarity(
    lostItem.distinguishingFeatures || '',
    foundItem.distinguishingFeatures || ''
  );
  score += Math.round(featOverlap * 15);
  return Math.min(100, score);
}

function computeLocationScore(lostItem, foundItem) {
  const c1 = lostItem.location?.coordinates || {};
  const c2 = foundItem.location?.coordinates || {};
  const distanceMeters = haversineMeters(c1.lat, c1.lng, c2.lat, c2.lng);

  let geoScore = 15;
  if (distanceMeters <= 100) geoScore = 98;
  else if (distanceMeters <= 250) geoScore = 90;
  else if (distanceMeters <= 600) geoScore = 78;
  else if (distanceMeters <= 1500) geoScore = 58;
  else if (distanceMeters <= 4000) geoScore = 36;

  const nameOverlap = cosineTokenSimilarity(
    `${lostItem.location?.name || ''} ${lostItem.location?.building || ''}`,
    `${foundItem.location?.name || ''} ${foundItem.location?.building || ''}`
  );

  return {
    distanceMeters,
    score: Math.min(100, Math.round(geoScore * 0.8 + nameOverlap * 20)),
  };
}

function computeTimeScore(lostItem, foundItem) {
  const lostMs = new Date(lostItem.dateLost).getTime();
  const foundMs = new Date(foundItem.dateFound).getTime();
  const diffHours = Math.round((foundMs - lostMs) / (1000 * 60 * 60));
  const absHours = Math.abs(diffHours);

  // If found clearly > 48 hours BEFORE lost, strong negative signal
  if (diffHours < -48) {
    return { timeDifferenceHours: diffHours, score: 12 };
  }
  let score = 20;
  if (absHours <= 6) score = 98;
  else if (absHours <= 24) score = 88;
  else if (absHours <= 72) score = 74;
  else if (absHours <= 168) score = 55;
  else if (absHours <= 336) score = 35;
  return { timeDifferenceHours: diffHours, score };
}

export function classifyConfidence(score) {
  if (score >= 75) return 'High';
  if (score >= 50) return 'Medium';
  return 'Low';
}

export async function scoreCandidatePair(lostItem, foundItem) {
  // Deterministic calculations always run for transparent metrics
  const imageSimilarity = computeImageSimilarityFallback(lostItem, foundItem);
  const descCombinedA = `${lostItem.title} ${lostItem.description} ${lostItem.distinguishingFeatures || ''}`;
  const descCombinedB = `${foundItem.title} ${foundItem.description} ${foundItem.distinguishingFeatures || ''}`;
  const rawDescSim = cosineTokenSimilarity(descCombinedA, descCombinedB);
  const descriptionSimilarity = Math.min(98, Math.max(10, Math.round(rawDescSim * 115)));

  const attributeMatch = computeAttributeScore(lostItem, foundItem);
  const { distanceMeters, score: locationProximity } = computeLocationScore(lostItem, foundItem);
  const { timeDifferenceHours, score: timeProximity } = computeTimeScore(lostItem, foundItem);

  let finalBreakdown = {
    imageSimilarity,
    descriptionSimilarity,
    attributeMatch,
    locationProximity,
    timeProximity,
  };

  let matchingReasons = [];
  let differences = [];
  let aiExplanation = '';
  let recommendedAction = '';
  let engineSource = 'fallback-deterministic';

  // Category/location/brand/color reasons
  if (lostItem.category === foundItem.category) {
    matchingReasons.push(`Both reports belong to the ${lostItem.category} category`);
  } else {
    differences.push(`Category differs (${lostItem.category} vs ${foundItem.category})`);
  }

  if (lostItem.brand && foundItem.brand) {
    if (lostItem.brand.toLowerCase() === foundItem.brand.toLowerCase()) {
      matchingReasons.push(`Matching brand identified: ${lostItem.brand}`);
    } else {
      differences.push(`Brand differs (${lostItem.brand} vs ${foundItem.brand})`);
    }
  }

  if (lostItem.color && foundItem.color) {
    if (cosineTokenSimilarity(lostItem.color, foundItem.color) > 0.4) {
      matchingReasons.push(`Consistent color profile (${lostItem.color} / ${foundItem.color})`);
    } else {
      differences.push(`Color description varies (${lostItem.color} vs ${foundItem.color})`);
    }
  }

  if (distanceMeters <= 600) {
    matchingReasons.push(`Found within ~${distanceMeters}m of the reported loss location`);
  } else {
    differences.push(`Locations are ~${(distanceMeters / 1000).toFixed(1)}km apart`);
  }

  if (timeDifferenceHours >= -12 && timeDifferenceHours <= 72) {
    matchingReasons.push(`Timeline aligns (${Math.abs(timeDifferenceHours)}h window between reports)`);
  } else if (timeDifferenceHours < -48) {
    differences.push(`Found timestamp precedes reported loss date by ${Math.abs(timeDifferenceHours)}h`);
  } else {
    differences.push(`${Math.abs(timeDifferenceHours)}h elapsed between lost and found timestamps`);
  }

  if (descriptionSimilarity >= 45) {
    matchingReasons.push('Strong semantic & feature overlap in descriptions');
  }

  // Optional Gemini enhancement when API key is configured
  if (isGeminiConfigured() && lostItem.category === foundItem.category) {
    const geminiPrompt = `You are the RE:CLAIM AI Matchmaking Agent. Compare these two Lost & Found reports and evaluate potential match likelihood. Never claim ownership is proven.
Return strict JSON:
{
  "imageSimilarity": number (0-100),
  "descriptionSimilarity": number (0-100),
  "matchingReasons": string[] (2-4 concise reasons),
  "differences": string[] (1-3 concise differences or caveats),
  "aiExplanation": string (2-3 sentences),
  "recommendedAction": string (1 concise action)
}
LOST REPORT: Title="${lostItem.title}", Brand="${lostItem.brand}", Color="${lostItem.color}", Desc="${lostItem.description}", Features="${lostItem.distinguishingFeatures}", Location="${lostItem.location?.name}"
FOUND REPORT: Title="${foundItem.title}", Brand="${foundItem.brand}", Color="${foundItem.color}", Desc="${foundItem.description}", Features="${foundItem.distinguishingFeatures}", Location="${foundItem.location?.name}"`;

    const geminiRes = await callGeminiJson({
      prompt: geminiPrompt,
      imageUrls: [...(lostItem.images || []).slice(0, 1), ...(foundItem.images || []).slice(0, 1)],
    });

    if (geminiRes.available && geminiRes.data) {
      const g = geminiRes.data;
      if (typeof g.imageSimilarity === 'number') {
        finalBreakdown.imageSimilarity = Math.max(0, Math.min(100, Math.round(g.imageSimilarity)));
      }
      if (typeof g.descriptionSimilarity === 'number') {
        finalBreakdown.descriptionSimilarity = Math.max(
          0,
          Math.min(100, Math.round(g.descriptionSimilarity))
        );
      }
      if (Array.isArray(g.matchingReasons) && g.matchingReasons.length) {
        matchingReasons = g.matchingReasons.slice(0, 4);
      }
      if (Array.isArray(g.differences)) {
        differences = g.differences.slice(0, 3);
      }
      if (g.aiExplanation) aiExplanation = g.aiExplanation;
      if (g.recommendedAction) recommendedAction = g.recommendedAction;
      engineSource = 'gemini-ai';
    }
  }

  // Weighted scoring model:
  // Image: 30%, Description: 25%, Attributes: 20%, Location: 15%, Time: 10%
  const weightedScore = Math.round(
    finalBreakdown.imageSimilarity * 0.3 +
      finalBreakdown.descriptionSimilarity * 0.25 +
      finalBreakdown.attributeMatch * 0.2 +
      finalBreakdown.locationProximity * 0.15 +
      finalBreakdown.timeProximity * 0.1
  );

  const confidenceScore = Math.max(5, Math.min(99, weightedScore));
  const confidenceLevel = classifyConfidence(confidenceScore);

  if (!aiExplanation) {
    aiExplanation =
      confidenceLevel === 'High'
        ? `Transparent matching engine detected strong multi-signal alignment (${confidenceScore}%) across ${lostItem.category} attributes, textual description, and ${distanceMeters}m proximity. Private ownership verification is required before handover.`
        : confidenceLevel === 'Medium'
        ? `Moderate alignment (${confidenceScore}%) detected across category and partial descriptive/spatial signals. Recommend side-by-side inspection and AI ownership verification questions.`
        : `Low overall signal overlap (${confidenceScore}%). Differences in description, timing, or location suggest this may be an unrelated item.`;
  }

  if (!recommendedAction) {
    recommendedAction =
      confidenceLevel === 'High'
        ? 'Start AI Ownership Verification immediately'
        : confidenceLevel === 'Medium'
        ? 'Review side-by-side details and initiate Verification if recognizable'
        : 'Keep as low-priority candidate or dismiss match';
  }

  return {
    confidenceScore,
    confidenceLevel,
    scoreBreakdown: finalBreakdown,
    distanceMeters,
    timeDifferenceHours,
    matchingReasons,
    differences,
    aiExplanation,
    recommendedAction,
    engineSource,
  };
}
