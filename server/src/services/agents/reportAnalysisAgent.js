import { callGeminiJson, isGeminiConfigured } from '../geminiService.js';
import { tokenize } from '../matchingEngine.js';

export async function runReportAnalysisAgent(item, type = 'lost') {
  const combined = `${item.title} ${item.description} ${item.distinguishingFeatures || ''} ${item.brand || ''} ${item.color || ''}`;
  const keywords = Array.from(new Set(tokenize(combined))).slice(0, 12);

  if (isGeminiConfigured()) {
    const res = await callGeminiJson({
      prompt: `You are the RE:CLAIM AI Report Analysis Agent. Extract structured attributes from this ${type} item report.
Return strict JSON:
{
  "structuredSummary": string (1-2 concise sentences),
  "extractedAttributes": string[] (3-6 concise attributes),
  "keywords": string[] (5-10 keywords)
}
Title: ${item.title}
Category: ${item.category}
Brand: ${item.brand}
Color: ${item.color}
Description: ${item.description}
Features: ${item.distinguishingFeatures}`,
    });

    if (res.available && res.data) {
      return {
        engineSource: 'gemini-ai',
        summary: `Structured ${item.category} report via Gemini AI`,
        analysis: {
          structuredSummary: res.data.structuredSummary || item.description.slice(0, 140),
          extractedAttributes: Array.isArray(res.data.extractedAttributes)
            ? res.data.extractedAttributes.slice(0, 6)
            : keywords.slice(0, 5),
          keywords: Array.isArray(res.data.keywords) ? res.data.keywords.slice(0, 10) : keywords,
          source: 'gemini',
          analyzedAt: new Date(),
        },
      };
    }
  }

  const attributes = [
    item.category,
    item.brand ? `Brand: ${item.brand}` : null,
    item.color ? `Color: ${item.color}` : null,
    item.location?.name ? `Zone: ${item.location.name}` : null,
    ...keywords.slice(0, 3),
  ].filter(Boolean);

  return {
    engineSource: 'fallback-deterministic',
    summary: `Extracted ${attributes.length} attributes and ${keywords.length} semantic keywords`,
    analysis: {
      structuredSummary: `${item.category} item (${item.color || 'unspecified color'}${
        item.brand ? `, ${item.brand}` : ''
      }) reported near ${item.location?.name || 'campus'}.`,
      extractedAttributes: attributes,
      keywords,
      source: 'fallback',
      analyzedAt: new Date(),
    },
  };
}
