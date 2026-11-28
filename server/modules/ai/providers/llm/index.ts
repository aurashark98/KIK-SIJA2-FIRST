import type { LLMProvider } from './llm.interface.js';
import { GeminiLLMProvider } from './gemini.llm.js';
import { OpenAILLMProvider } from './openai.llm.js';
import { RuleBasedIndonesianLLMProvider } from './rule-based.llm.js';

export function getLLMProvider(): LLMProvider {
  const preferred = (process.env.AI_PROVIDER || '').toLowerCase();

  // 1. Explicit Gemini
  if (preferred === 'gemini' && process.env.GEMINI_API_KEY) {
    return new GeminiLLMProvider();
  }

  // 2. Explicit OpenAI
  if (preferred === 'openai' && process.env.OPENAI_API_KEY) {
    return new OpenAILLMProvider();
  }

  // 3. Auto-detect Gemini
  if (process.env.GEMINI_API_KEY) {
    return new GeminiLLMProvider();
  }

  // 4. Auto-detect OpenAI
  if (process.env.OPENAI_API_KEY) {
    return new OpenAILLMProvider();
  }

  // 5. Fallback rule-based
  return new RuleBasedIndonesianLLMProvider();
}
