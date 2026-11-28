import type { BackgroundRemovalProvider } from './bg-removal.interface.js';
import { RemoveBgProvider } from './removebg.provider.js';
import { ReplicateBgRemovalProvider } from './replicate.provider.js';
import { SharpLocalCutoutProvider } from './sharp-local.provider.js';

export function getBackgroundRemovalProvider(): BackgroundRemovalProvider {
  const preferred = (process.env.IMAGE_PROVIDER || '').toLowerCase();

  if (preferred === 'removebg' && process.env.REMOVE_BG_API_KEY) {
    return new RemoveBgProvider();
  }
  if (preferred === 'replicate' && process.env.REPLICATE_API_TOKEN) {
    return new ReplicateBgRemovalProvider();
  }
  if (process.env.REMOVE_BG_API_KEY) {
    return new RemoveBgProvider();
  }
  if (process.env.REPLICATE_API_TOKEN) {
    return new ReplicateBgRemovalProvider();
  }
  return new SharpLocalCutoutProvider();
}
