import { GoogleGenAI } from '@google/genai';
import { geminiConfig } from '../../../../config/gemini.config.js';
import type { VisionStructuredResult } from '../../types/ai.types.js';
import type { VisionProvider } from './vision.interface.js';

export class GeminiVisionProvider implements VisionProvider {
  readonly name = 'Google Gemini Vision (Official SDK)';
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
        throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server.');
      }
      // apiVersion v1beta required for responseMimeType (JSON mode) support
      this.client = new GoogleGenAI({ apiKey: key, httpOptions: { apiVersion: 'v1beta' } });
    }
    return this.client;
  }

  async analyzeImage(imageBuffer: Buffer, mimeType: string): Promise<VisionStructuredResult> {
    const ai = this.getClient();
    const base64Data = imageBuffer.toString('base64');
    const timeoutMs = geminiConfig.timeoutMs;

    const prompt = `Anda adalah AI Ahli Analisis Produk Visual untuk UMKM Indonesia.
Analisis foto produk berikut dan berikan data dalam format JSON murni:
{
  "likelyCategory": "Kategori produk (misal: Makanan & Minuman, Fashion, Skincare, Kerajinan, dll) atau null jika tidak jelas",
  "visibleProductType": "Jenis fisik produk yang terlihat (misal: Botol serum kaca pipet, Kemeja batik tulis, Keripik dalam standing pouch)",
  "dominantColors": ["#Hex1", "#Hex2"],
  "visualCharacteristics": ["Deskripsi fisik produk yang benar-benar terlihat"],
  "suggestedMarketingAngles": ["Sudut pandang promosi berdasarkan tampilan fisik produk"],
  "suggestedAudience": "Target konsumen yang cocok atau null jika tidak spesifik",
  "suggestedPhotographyStyle": "Gaya fotografi studio yang disarankan",
  "confidence": 0.95
}
PENTING:
- Bedakan antara fakta yang terlihat dan asumsi.
- JANGAN PERNAH mengarang sertifikasi (Halal/BPOM/ISO), kandungan kimiawi, atau klaim medis yang tidak tercantum di foto.
- Kembalikan HANYA format JSON valid.`;

    const modelsToTry = [this.model, geminiConfig.fallbackModel].filter(
      (m, i, arr) => arr.indexOf(m) === i
    );

    let lastError: any = null;

    for (const targetModel of modelsToTry) {
      for (let attempt = 1; attempt <= geminiConfig.maxRetries; attempt++) {
        try {
          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error(`Gemini Vision timeout setelah ${timeoutMs}ms.`)), timeoutMs)
          );

          const generatePromise = ai.models.generateContent({
            model: targetModel,
            contents: [
              prompt,
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
            config: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          });

          const response = await Promise.race([generatePromise, timeoutPromise]);
          const rawText = response?.text;

          if (!rawText) {
            throw new Error('Respons kosong diterima dari Gemini Vision.');
          }

          const cleaned = rawText.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
          return JSON.parse(cleaned) as VisionStructuredResult;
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

  private sanitizeError(err: any): Error {
    const raw = String(err?.message || err || 'Gemini Vision Error');
    const safeMsg = raw.replace(/key=[a-zA-Z0-9_\-\.]+/gi, 'key=***');

    if (safeMsg.includes('503') || safeMsg.includes('high demand') || safeMsg.includes('UNAVAILABLE')) {
      return new Error('Layanan visual Gemini sedang mengalami beban tinggi (HTTP 503). Kredit Anda tidak terpotong, silakan coba beberapa saat lagi.');
    }
    if (safeMsg.includes('429') || safeMsg.includes('RESOURCE_EXHAUSTED')) {
      return new Error('Batas laju permintaan Gemini Vision tercapai (Rate Limit 429). Silakan tunggu sebentar.');
    }
    return new Error(`Gemini Vision Error: ${safeMsg}`);
  }
}
