export interface GeminiGenerateInput {
  systemInstruction: string;
  userText: string;
  maxOutputTokens: number;
}

export type GeminiResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'disabled' | 'timeout' | 'rate_limited' | 'blocked' | 'empty' | 'http_error' | 'network' };

export interface GeminiConfig {
  enabled: boolean;
  apiKey: string;
  model: string;
  timeoutMs: number;
}
