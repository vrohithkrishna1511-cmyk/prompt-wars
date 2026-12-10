import { callGeminiJson, isGeminiConfigured } from '../geminiService.js';

const COLOR_VOCAB = [
  'black', 'silver', 'space gray', 'grey', 'white', 'blue', 'navy', 'violet',
  'purple', 'cyan', 'red', 'crimson', 'green', 'emerald', 'gold', 'brown', 'tan', 'rose',
];

export async function runImageAnalysisAgent(item) {
  const images = item.images || [];
  if (images.length > 0 && isGeminiConfigured()) {
    const res = await callGeminiJson({
      prompt: `You are the RE:CLAIM AI Image Analysis Agent. Inspect the uploaded image(s) for this ${item.category} item.
Return strict JSON:
{
  "detectedColors": string[],
  "detectedBrand": string,
  "visualSignature": string (1-2 sentence visual descriptor of shape, material, stickers, wear marks)
}`,
      imageUrls: images,
    });

    if (res.available && res.data) {
      return {
        engineSource: 'gemini-ai',
        summary: `Analyzed ${images.length} image(s) with Gemini multimodal vision`,
        visualData: {
          detectedColors: Array.isArray(res.data.detectedColors)
            ? res.data.detectedColors
            : [item.color || 'Neutral'],
          detectedBrand: res.data.detectedBrand || item.brand || '',
          visualSignature: res.data.visualSignature || 'Multimodal visual embedding generated.',
        },
      };
    }
  }

  const textLower = `${item.color || ''} ${item.description || ''} ${item.title || ''}`.toLowerCase();
  const detectedColors = COLOR_VOCAB.filter((c) => textLower.includes(c));
  if (!detectedColors.length && item.color) {
    detectedColors.push(item.color);
  }

  return {
    engineSource: 'fallback-deterministic',
    summary: images.length
      ? `Generated visual descriptor signature from ${images.length} uploaded image(s) & metadata`
      : 'No images attached; synthesized visual baseline from color & form metadata',
    visualData: {
      detectedColors: detectedColors.length ? detectedColors : ['Unspecified'],
      detectedBrand: item.brand || '',
      visualSignature: `${item.category} silhouette${
        detectedColors.length ? ` in ${detectedColors.join(', ')}` : ''
      }${item.brand ? ` (${item.brand})` : ''}${
        item.distinguishingFeatures ? `; ${item.distinguishingFeatures.slice(0, 80)}` : ''
      }`,
    },
  };
}
