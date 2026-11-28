import type { LLMCompletionOptions, LLMProvider } from './llm.interface.js';

export class OpenAILLMProvider implements LLMProvider {
  readonly name = 'OpenAI GPT';
  readonly model: string;
  private apiKey: string | undefined;

  constructor(apiKey?: string, model = 'gpt-4o-mini') {
    this.apiKey = apiKey || process.env.OPENAI_API_KEY;
    this.model = process.env.OPENAI_MODEL || model;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async generateText(prompt: string, options: LLMCompletionOptions = {}): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('OPENAI_API_KEY tidak dikonfigurasi pada server.');
    }

    const endpoint = 'https://api.openai.com/v1/chat/completions';
    const timeoutMs = options.timeoutMs || 25000;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const messages = [];
    if (options.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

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
          messages,
          temperature: options.temperature ?? 0.7,
          max_tokens: options.maxTokens ?? 2048,
          response_format: options.jsonMode ? { type: 'json_object' } : undefined,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`OpenAI API Error (HTTP ${response.status}): ${errBody.slice(0, 300)}`);
      }

      const data = await response.json();
      const rawText = data?.choices?.[0]?.message?.content;
      if (!rawText) {
        throw new Error('Respons kosong diterima dari OpenAI API.');
      }

      return rawText;
    } catch (err: any) {
      if (err.name === 'AbortError') {
        throw new Error(`Permintaan ke OpenAI API timeout setelah ${timeoutMs}ms.`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async generateJSON<T = any>(prompt: string, options: LLMCompletionOptions = {}): Promise<T> {
    const text = await this.generateText(prompt, { ...options, jsonMode: true });
    try {
      const cleaned = text.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
      return JSON.parse(cleaned) as T;
    } catch {
      throw new Error(`Format respons OpenAI tidak valid sebagai JSON: ${text.slice(0, 200)}`);
    }
  }
}
