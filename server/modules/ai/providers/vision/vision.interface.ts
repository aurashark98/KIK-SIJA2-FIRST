import type { VisionStructuredResult } from '../../types/ai.types.js';

export interface VisionProvider {
  readonly name: string;
  readonly model: string;
  isConfigured(): boolean;
  analyzeImage(imageBuffer: Buffer, mimeType: string): Promise<VisionStructuredResult>;
}
