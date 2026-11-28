/**
 * Centralized Google Gemini AI Configuration
 * All Gemini model parameters, credentials, and resilience policies are managed here.
 */

export interface GeminiConfig {
  apiKey: string | undefined;
  primaryModel: string;
  fallbackModel: string;
  isConfigured: () => boolean;
  timeoutMs: number;
  maxRetries: number;
}

export const geminiConfig: GeminiConfig = {
  get apiKey(): string | undefined {
    return process.env.GEMINI_API_KEY;
  },
  get primaryModel(): string {
    return process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  },
  get fallbackModel(): string {
    return process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite';
  },
  isConfigured(): boolean {
    return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
  },
  timeoutMs: 30000,
  maxRetries: 3,
};
