import type { ImageEnhancementProvider } from './enhancement.interface.js';
import { SharpEnhancementProvider } from './sharp.enhancement.js';

let instance: ImageEnhancementProvider | null = null;

export function getImageEnhancementProvider(): ImageEnhancementProvider {
  if (!instance) {
    instance = new SharpEnhancementProvider();
  }
  return instance;
}
