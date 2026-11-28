import sharp from 'sharp';
import type { BackgroundRemovalProvider, BackgroundRemovalResult } from './bg-removal.interface.js';

export class RemoveBgProvider implements BackgroundRemovalProvider {
  readonly name = 'Remove.bg Production API';
  readonly model = 'removebg-v1';
  private apiKey: string | undefined;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.REMOVE_BG_API_KEY;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  async removeBackground(imageBuffer: Buffer, _mimeType: string): Promise<BackgroundRemovalResult> {
    if (!this.isConfigured()) {
      throw new Error('REMOVE_BG_API_KEY tidak dikonfigurasi pada server.');
    }

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(imageBuffer)], { type: 'image/png' });
    formData.append('image_file', blob, 'input.png');
    formData.append('size', 'auto');
    formData.append('format', 'png');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch('https://api.remove.bg/v1.0/removebg', {
        method: 'POST',
        headers: {
          'X-Api-Key': this.apiKey!,
        },
        body: formData,
        signal: controller.signal,
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`Remove.bg Error (HTTP ${response.status}): ${errText.slice(0, 300)}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const transparentPngBuffer = Buffer.from(arrayBuffer);
      const meta = await sharp(transparentPngBuffer).metadata();

      return {
        transparentPngBuffer,
        width: meta.width || 800,
        height: meta.height || 800,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
