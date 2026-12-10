import fs from 'fs';
import path from 'path';
import { env } from '../config/env.js';
import { UPLOADS_DIR } from '../middleware/upload.js';

export function isGeminiConfigured() {
  return Boolean(env.geminiApiKey && env.geminiApiKey.trim().length > 10);
}

function loadLocalImageInlineData(imageUrl) {
  try {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('data:image/')) {
      const [meta, base64] = imageUrl.split(',');
      const mimeType = meta.match(/data:(image\/[^;]+)/)?.[1] || 'image/png';
      return { inlineData: { mimeType, data: base64 } };
    }
    if (imageUrl.startsWith('/uploads/')) {
      const filePath = path.join(UPLOADS_DIR, path.basename(imageUrl));
      if (fs.existsSync(filePath)) {
        const ext = path.extname(filePath).toLowerCase();
        const mimeMap = {
          '.png': 'image/png',
          '.jpg': 'image/jpeg',
          '.jpeg': 'image/jpeg',
          '.webp': 'image/webp',
          '.gif': 'image/gif',
        };
        const mimeType = mimeMap[ext];
        if (!mimeType) return null;
        const data = fs.readFileSync(filePath).toString('base64');
        return { inlineData: { mimeType, data } };
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function callGeminiJson({ prompt, imageUrls = [], timeoutMs = 12000 }) {
  if (!isGeminiConfigured()) {
    return { available: false, data: null, reason: 'GEMINI_API_KEY not configured' };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${env.geminiModel}:generateContent?key=${env.geminiApiKey}`;
  const parts = [{ text: prompt }];

  for (const url of imageUrls.slice(0, 2)) {
    const inline = loadLocalImageInlineData(url);
    if (inline) parts.push(inline);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.abort ? controller.signal : undefined,
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.25,
          responseMimeType: 'application/json',
        },
      }),
    });

    clearTimeout(timer);
    if (!response.ok) {
      return { available: false, data: null, reason: `Gemini HTTP ${response.status}` };
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return { available: false, data: null, reason: 'Empty Gemini response' };
    }

    const parsed = JSON.parse(rawText);
    return { available: true, data: parsed };
  } catch (err) {
    clearTimeout(timer);
    return { available: false, data: null, reason: err.message };
  }
}
