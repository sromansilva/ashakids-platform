import { settings } from '../../../core/config.js';
import type { GeminiConfig, GeminiGenerateInput, GeminiResult } from '../domain/gemini.types.js';

const defaultConfig: GeminiConfig = {
  enabled: settings.CHATBOT_AI_ENABLED,
  apiKey: settings.GEMINI_API_KEY,
  model: settings.GEMINI_MODEL,
  timeoutMs: settings.GEMINI_TIMEOUT_MS,
};

export class GeminiClient {
  constructor(private readonly config: GeminiConfig = defaultConfig) {}

  async generate({ systemInstruction, userText, maxOutputTokens }: GeminiGenerateInput): Promise<GeminiResult> {
    if (!this.config.enabled || !this.config.apiKey.trim()) return { ok: false, reason: 'disabled' };

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, this.config.timeoutMs);
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.config.model)}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.config.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: [{ role: 'user', parts: [{ text: userText }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens },
          safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT']
            .map((category) => ({ category, threshold: 'BLOCK_LOW_AND_ABOVE' })),
        }),
        signal: controller.signal,
      });
      if (response.status === 429) return { ok: false, reason: 'rate_limited' };
      if (!response.ok) return { ok: false, reason: 'http_error' };
      const data: unknown = await response.json();
      if (!data || typeof data !== 'object') return { ok: false, reason: 'empty' };
      const payload = data as { promptFeedback?: { blockReason?: string }; candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: unknown }> } }> };
      if (payload.promptFeedback?.blockReason && payload.promptFeedback.blockReason !== 'BLOCK_REASON_UNSPECIFIED') return { ok: false, reason: 'blocked' };
      const candidate = Array.isArray(payload.candidates) ? payload.candidates[0] : undefined;
      if (candidate?.finishReason && ['SAFETY', 'RECITATION', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII', 'IMAGE_SAFETY'].includes(candidate.finishReason)) return { ok: false, reason: 'blocked' };
      const parts = candidate?.content?.parts;
      const text = Array.isArray(parts) ? parts.map((part) => typeof part?.text === 'string' ? part.text : '').join('').trim() : '';
      return text ? { ok: true, text } : { ok: false, reason: 'empty' };
    } catch {
      return { ok: false, reason: timedOut ? 'timeout' : 'network' };
    } finally {
      clearTimeout(timer);
    }
  }
}
