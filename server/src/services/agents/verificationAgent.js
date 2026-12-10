import { callGeminiJson, isGeminiConfigured } from '../geminiService.js';
import { cosineTokenSimilarity, tokenize } from '../matchingEngine.js';

export async function generateVerificationQuestionsForPair({ lostItem, foundItem }) {
  const privateFound = foundItem.privateInspectionNotes || foundItem.distinguishingFeatures || '';
  const privateLost = lostItem.privateVerificationDetails || lostItem.distinguishingFeatures || '';

  if (isGeminiConfigured()) {
    const res = await callGeminiJson({
      prompt: `You are the RE:CLAIM AI Verification Agent. Generate 3 specific ownership verification questions to test whether a claimant truly owns this found item.
CRITICAL RULES:
- Base questions on private characteristics, hidden marks, stickers, wallpaper/case details, or unseen interior contents.
- NEVER reveal the private details inside the question prompt itself!
Return strict JSON:
{
  "questions": [
    {
      "prompt": string,
      "category": "hidden-mark" | "sticker-accessory" | "wallpaper-case" | "unseen-feature" | "contents",
      "hint": string,
      "referenceAnswer": string,
      "expectedKeywords": string[]
    }
  ]
}
Found Item Title: ${foundItem.title}
Category: ${foundItem.category}
Found Private Inspection Notes: ${privateFound}
Lost Private Details: ${privateLost}`,
    });

    if (res.available && Array.isArray(res.data?.questions) && res.data.questions.length >= 2) {
      return {
        engineSource: 'gemini-ai',
        summary: `Generated ${res.data.questions.length} dynamic private-feature questions via Gemini AI`,
        questions: res.data.questions.slice(0, 4),
      };
    }
  }

  // Deterministic dynamic question generator based on category & private notes
  const refText = `${privateFound} ${privateLost}`.trim();
  const keywords = Array.from(new Set(tokenize(refText))).slice(0, 10);

  const categoryTemplates = {
    Electronics: [
      {
        prompt: 'Describe the lock-screen wallpaper, protective case design, or any stickers/decals on the device.',
        category: 'wallpaper-case',
        hint: 'Be specific about colors, artwork, or sticker placement.',
      },
      {
        prompt: 'Are there any hidden scratches, dents, engravings, or serial/asset markings not visible in the public photo?',
        category: 'hidden-mark',
        hint: 'Mention exact corner, bezel, or back-plate details.',
      },
      {
        prompt: 'What accessory, cable, or custom tag was attached or stored alongside the device?',
        category: 'sticker-accessory',
        hint: 'E.g. strap, dongle, AirTag, or sleeve pocket item.',
      },
    ],
    Wallets: [
      {
        prompt: 'List 2–3 specific cards, passes, or keepsakes kept inside the wallet (do not enter full card numbers).',
        category: 'contents',
        hint: 'E.g. transit card, library pass, photo, or loyalty card.',
      },
      {
        prompt: 'Describe any scuff, stitching flaw, embossing, or hidden pocket detail inside the wallet.',
        category: 'hidden-mark',
        hint: 'Mention lining color or fold wear.',
      },
      {
        prompt: 'What is the inner lining color or zipper/clasp style of the wallet?',
        category: 'unseen-feature',
        hint: 'Describe interior compartments.',
      },
    ],
    Bags: [
      {
        prompt: 'Name at least two items stored inside the front or hidden interior pocket of the bag.',
        category: 'contents',
        hint: 'E.g. notebook, charger, bottle, pen brand.',
      },
      {
        prompt: 'Describe any keychain, pin, luggage tag, or custom patch attached to the bag.',
        category: 'sticker-accessory',
        hint: 'State color or text on the tag/pin.',
      },
      {
        prompt: 'Mention any wear mark, stain, or zipper pull modification not obvious from the front image.',
        category: 'hidden-mark',
        hint: 'Bottom corner, strap buckle, or inner label.',
      },
    ],
  };

  const fallbackPool = categoryTemplates[foundItem.category] || [
    {
      prompt: 'Describe a specific hidden identifying mark, engraving, or wear detail not visible in the public listing.',
      category: 'hidden-mark',
      hint: 'Location and shape of the mark.',
    },
    {
      prompt: 'What sticker, keychain, tag, or accompanying accessory was attached or inside?',
      category: 'sticker-accessory',
      hint: 'Color, text, or material.',
    },
    {
      prompt: 'Provide any additional private detail (contents, initials, or case/lining detail) only the owner would know.',
      category: 'unseen-feature',
      hint: 'Be concise and factual.',
    },
  ];

  const questions = fallbackPool.map((q) => ({
    ...q,
    referenceAnswer: refText || foundItem.distinguishingFeatures || foundItem.description,
    expectedKeywords: keywords.length ? keywords : tokenize(foundItem.description).slice(0, 6),
  }));

  return {
    engineSource: 'fallback-deterministic',
    summary: `Synthesized ${questions.length} private verification questions from item inspection metadata`,
    questions,
  };
}

export async function evaluateVerificationAnswers({ questionsWithRefs, foundItem, lostItem }) {
  const suspiciousFlags = [];

  if (isGeminiConfigured()) {
    const qaPayload = questionsWithRefs.map((q, idx) => ({
      index: idx + 1,
      question: q.prompt,
      referencePrivateTruth: q.referenceAnswer,
      claimantAnswer: q.claimantAnswer,
    }));

    const res = await callGeminiJson({
      prompt: `You are the RE:CLAIM AI Verification Agent. Score each claimant answer against the private reference truth.
Flag suspicious, overly generic, or contradictory responses. Remember: AI confidence assists human reviewers and is NEVER proof of ownership alone.
Return strict JSON:
{
  "questionScores": [{ "index": number, "score": number (0-100), "note": string }],
  "overallConfidence": number (0-100),
  "aiAssessment": string (2-3 sentences),
  "suspiciousFlags": string[]
}
Item: ${foundItem.title} (${foundItem.category})
QA Pairs: ${JSON.stringify(qaPayload)}`,
    });

    if (res.available && res.data && Array.isArray(res.data.questionScores)) {
      return {
        engineSource: 'gemini-ai',
        summary: `Evaluated ${questionsWithRefs.length} answers via Gemini AI (${res.data.overallConfidence}% confidence)`,
        questionScores: res.data.questionScores,
        overallConfidence: Math.max(0, Math.min(100, Math.round(res.data.overallConfidence || 50))),
        aiAssessment:
          res.data.aiAssessment ||
          'AI assessment completed. Pending administrator or authorized finder review before handover.',
        suspiciousFlags: Array.isArray(res.data.suspiciousFlags) ? res.data.suspiciousFlags : [],
      };
    }
  }

  const questionScores = questionsWithRefs.map((q, idx) => {
    const ans = (q.claimantAnswer || '').trim();
    if (ans.length < 4) {
      suspiciousFlags.push(`Question ${idx + 1}: Extremely brief or empty response.`);
      return { index: idx + 1, score: 12, note: 'Insufficient detail provided.' };
    }
    const refPool = `${q.referenceAnswer || ''} ${(q.expectedKeywords || []).join(' ')} ${
      foundItem.distinguishingFeatures || ''
    } ${lostItem.distinguishingFeatures || ''}`;
    const sim = cosineTokenSimilarity(ans, refPool);
    const ansTokens = tokenize(ans);
    const expected = new Set((q.expectedKeywords || []).map((k) => k.toLowerCase()));
    const keywordHits = ansTokens.filter((t) => expected.has(t)).length;

    let score = Math.round(sim * 70 + Math.min(30, keywordHits * 12) + 18);
    if (/^(yes|no|idk|mine|black|normal|nothing)$/i.test(ans)) {
      score = Math.min(score, 22);
      suspiciousFlags.push(`Question ${idx + 1}: Generic one-word answer flagged for manual review.`);
    }
    score = Math.max(10, Math.min(96, score));

    return {
      index: idx + 1,
      score,
      note:
        score >= 70
          ? 'Strong alignment with private inspection records.'
          : score >= 45
          ? 'Partial detail overlap; human review advised.'
          : 'Low alignment with private item characteristics.',
    };
  });

  const overallConfidence = Math.round(
    questionScores.reduce((acc, q) => acc + q.score, 0) / Math.max(1, questionScores.length)
  );

  if (overallConfidence < 45) {
    suspiciousFlags.push('Overall verification confidence below 45% threshold.');
  }

  return {
    engineSource: 'fallback-deterministic',
    summary: `Scored ${questionsWithRefs.length} claimant responses (${overallConfidence}% confidence, ${suspiciousFlags.length} flag(s))`,
    questionScores,
    overallConfidence,
    aiAssessment:
      overallConfidence >= 70
        ? `Claimant demonstrated strong familiarity with hidden item characteristics (${overallConfidence}% AI confidence). Ready for administrator or authorized finder approval.`
        : overallConfidence >= 45
        ? `Partial verification match (${overallConfidence}% AI confidence). Reviewer should inspect answers carefully or request one clarifying detail in secure chat.`
        : `Low verification confidence (${overallConfidence}%). Answers did not sufficiently match private inspection notes; manual rejection or follow-up recommended.`,
    suspiciousFlags,
  };
}
