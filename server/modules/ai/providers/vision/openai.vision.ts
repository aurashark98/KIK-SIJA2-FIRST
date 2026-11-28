import type { VisionProvider } from './vision.interface.js';
import type { VisionStructuredResult } from '../../types/ai.types.js';

export class OpenAIVisionProvider implements VisionProvider {
  readonly name = 'OpenAI Vision';
  readonly model: string;
  private apiKey: string | undefined;

  constructor(apiKey?: string, model = 'gpt-4o-mini') {
    this.apiKey = apiKey || process.env.OPENAI_API_KEY;
    this.model = process.env.OPENAI_MODEL || model;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async analyzeImage(imageBuffer: Buffer, mimeType: string): Promise<VisionStructuredResult> {
    if (!this.isConfigured()) {
      throw new Error('OPENAI_API_KEY tidak dikonfigurasi untuk Vision Provider.');
    }

    const endpoint = 'https://api.openai.com/v1/chat/completions';
    const base64Data = imageBuffer.toString('base64');
    const dataUrl = `data:${mimeType};base64,${base64Data}`;

    const prompt = `Analisis foto produk UMKM berikut dan kembalikan JSON dengan skema:
{
  "likelyCategory": "kategori produk atau null",
  "visibleProductType": "jenis produk terlihat",
  "dominantColors": ["#hex1", "#hex2"],
  "visualCharacteristics": ["karakteristik visual"],
  "suggestedMarketingAngles": ["sudut pemasaran"],
  "suggestedAudience": "target audiens",
  "suggestedPhotographyStyle": "gaya foto studio",
  "confidence": 0.9
}
Jangan halusinasi sertifikasi atau kandungan yang tidak terlihat.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: dataUrl } },
              ],
            },
          ],
          response_format: { type: 'json_object' },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`OpenAI Vision Error (HTTP ${response.status}): ${errText.slice(0, 300)}`);
      }

      const data = await response.json();
      const rawText = data?.choices?.[0]?.message?.content;
      if (!rawText) throw new Error('Respons kosong diterima dari OpenAI Vision.');

      const cleaned = rawText.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
      return JSON.parse(cleaned) as VisionStructuredResult;
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
