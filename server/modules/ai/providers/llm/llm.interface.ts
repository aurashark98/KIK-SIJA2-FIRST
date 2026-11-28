export interface LLMCompletionOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
}

export interface LLMProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  generateText(prompt: string, options?: LLMCompletionOptions): Promise<string>;
  generateJSON<T = any>(prompt: string, options?: LLMCompletionOptions): Promise<T>;
}
