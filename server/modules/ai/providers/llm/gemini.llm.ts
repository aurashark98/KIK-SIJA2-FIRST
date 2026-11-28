import { GoogleGenAI } from '@google/genai';
import { geminiConfig } from '../../../../config/gemini.config.js';
import type { LLMCompletionOptions, LLMProvider } from './llm.interface.js';

export class GeminiLLMProvider implements LLMProvider {
  readonly name = 'Google Gemini AI (Official SDK)';
  readonly model: string;
  private client: GoogleGenAI | null = null;

  constructor(apiKey?: string, model?: string) {
    const key = apiKey || geminiConfig.apiKey;
    this.model = model || geminiConfig.primaryModel;
    if (key) {
      // apiVersion v1beta required for responseMimeType (JSON mode) support
      this.client = new GoogleGenAI({ apiKey: key, httpOptions: { apiVersion: 'v1beta' } });
    }
  }

  isConfigured(): boolean {
    return geminiConfig.isConfigured();
  }

  private getClient(): GoogleGenAI {
    if (!this.client) {
      const key = geminiConfig.apiKey;
      if (!key) {
        throw new Error('GEMINI_API_KEY belum dikonfigurasi pada environment server.');
      }
      // apiVersion v1beta required for responseMimeType (JSON mode) support
      this.client = new GoogleGenAI({ apiKey: key, httpOptions: { apiVersion: 'v1beta' } });
    }
    return this.client;
  }

  async generateText(prompt: string, options: LLMCompletionOptions = {}): Promise<string> {
    const ai = this.getClient();
    const timeoutMs = options.timeoutMs || geminiConfig.timeoutMs;
    const modelsToTry = [this.model, geminiConfig.fallbackModel].filter(
      (m, i, arr) => arr.indexOf(m) === i
    );

    let lastError: any = null;

    for (const targetModel of modelsToTry) {
      for (let attempt = 1; attempt <= geminiConfig.maxRetries; attempt++) {
        try {
          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Gemini API timeout setelah ${timeoutMs}ms.`)), timeoutMs)
          );

          const generatePromise = ai.models.generateContent({
            model: targetModel,
            contents: prompt,
            config: {
              systemInstruction: options.systemPrompt,
              temperature: options.temperature ?? 0.7,
              maxOutputTokens: options.maxTokens ?? 8192,
              responseMimeType: options.jsonMode ? 'application/json' : 'text/plain',
            },
          });

          const response = await Promise.race([generatePromise, timeoutPromise]);
          const text = response?.text;

          if (!text) {
            throw new Error(`Respons teks kosong diterima dari Gemini (${targetModel}).`);
          }

          return text;
        } catch (err: any) {
          lastError = err;
          const status = err.status || err.code;
          const isRetryable =
            status === 503 ||
            status === 429 ||
            err.status === 429 ||
            err.code === 429 ||
            err.message?.includes('429') ||
            err.message?.includes('RESOURCE_EXHAUSTED') ||
            err.message?.includes('high demand') ||
            err.message?.includes('timeout') ||
            err.message?.includes('UNAVAILABLE');

          // If daily quota or 503/429 persists on current model, try fallback model
          if (err.message?.includes('Quota exceeded') || (isRetryable && attempt === geminiConfig.maxRetries)) {
            break;
          }

          if (isRetryable && attempt < geminiConfig.maxRetries) {
            // Exponential backoff: 1s, 2s, 4s
            await new Promise((r) => setTimeout(r, 1000 * Math.pow(2, attempt - 1)));
            continue;
          }
          throw this.sanitizeError(err);
          throw this.sanitizeError(err);
        }
      }
    }

    throw this.sanitizeError(lastError);
  }

  async generateJSON<T = any>(prompt: string, options: LLMCompletionOptions = {}): Promise<T> {
    const rawText = await this.generateText(prompt, { ...options, jsonMode: true });
    
    // Strategy 1: Direct parse
    try {
      return JSON.parse(rawText.trim()) as T;
    } catch {}

    // Strategy 2: Remove markdown fences
    try {
      const stripped = rawText
        .replace(/^[\s\S]*?```(?:json)?\s*/i, '')
        .replace(/\s*```[\s\S]*$/i, '')
        .trim();
      return JSON.parse(stripped) as T;
    } catch {}

    // Strategy 3: Extract from first '{' to last '}'
    try {
      const firstBrace = rawText.indexOf('{');
      const lastBrace = rawText.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        const extracted = rawText.slice(firstBrace, lastBrace + 1);
        return JSON.parse(extracted) as T;
      }
      const firstBracket = rawText.indexOf('[');
      const lastBracket = rawText.lastIndexOf(']');
      if (firstBracket !== -1 && lastBracket > firstBracket) {
        const extracted = rawText.slice(firstBracket, lastBracket + 1);
        return JSON.parse(extracted) as T;
      }
    } catch {}

    // Strategy 4: Handle control characters inside strings properly
    try {
      const firstBrace = rawText.indexOf('{');
      const lastBrace = rawText.lastIndexOf('}');
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        // Sanitize control characters (U+0000 through U+001F) except \t, \r, \n when properly escaped
        const sanitized = rawText.slice(firstBrace, lastBrace + 1).replace(/[\u0000-\u001F]+/g, (match) => {
          if (match === '\n' || match === '\r\n') return '\n';
          return ' ';
        });
        return JSON.parse(sanitized) as T;
      }
    } catch {}

    // Log for diagnostic if debugging
    console.error('[Gemini JSON Parse Failure] Raw text was:\n', rawText);
    throw new Error(`Format respons Gemini tidak valid sebagai JSON: ${rawText.slice(0, 300)}`);
  }

  private sanitizeError(err: any): Error {
    const raw = String(err?.message || err || 'Gemini Service Error');
    // Ensure raw API keys or sensitive auth tokens are never leaked
    const safeMsg = raw.replace(/key=[a-zA-Z0-9_\-\.]+/gi, 'key=***');

    if (safeMsg.includes('503') || safeMsg.includes('high demand') || safeMsg.includes('UNAVAILABLE')) {
      return new Error('Layanan model Gemini sedang mengalami lonjakan beban server global (HTTP 503). Kredit Anda tidak terpotong, silakan coba sesaat lagi.');
    }
    if (safeMsg.includes('429') || safeMsg.includes('RESOURCE_EXHAUSTED')) {
      return new Error('Batas laju permintaan Gemini API tercapai (Rate Limit 429). Silakan tunggu sebentar sebelum mencoba lagi.');
    }
    if (safeMsg.includes('API_KEY_INVALID') || safeMsg.includes('403')) {
      return new Error('GEMINI_API_KEY tidak valid atau izin API belum diaktifkan di Google Cloud Console.');
    }

    return new Error(`Gemini AI Error: ${safeMsg}`);
  }
}
