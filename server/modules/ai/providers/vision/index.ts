import type { VisionProvider } from './vision.interface.js';
import { GeminiVisionProvider } from './gemini.vision.js';
import { OpenAIVisionProvider } from './openai.vision.js';
import { RuleBasedVisionProvider } from './rule-based.vision.js';

export function getVisionProvider(): VisionProvider {
  const preferred = (process.env.AI_PROVIDER || '').toLowerCase();

  if (preferred === 'gemini' && process.env.GEMINI_API_KEY) {
    return new GeminiVisionProvider();
  }
  if (preferred === 'openai' && process.env.OPENAI_API_KEY) {
    return new OpenAIVisionProvider();
  }
  if (process.env.GEMINI_API_KEY) {
    return new GeminiVisionProvider();
  }
  if (process.env.OPENAI_API_KEY) {
    return new OpenAIVisionProvider();
  }
  return new RuleBasedVisionProvider();
}
