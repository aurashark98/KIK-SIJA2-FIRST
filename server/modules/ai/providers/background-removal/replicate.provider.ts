import sharp from 'sharp';
import type { BackgroundRemovalProvider, BackgroundRemovalResult } from './bg-removal.interface.js';

export class ReplicateBgRemovalProvider implements BackgroundRemovalProvider {
  readonly name = 'Replicate RMBG AI';
  readonly model = 'briaai/rmbg-1.4';
  private apiToken: string | undefined;

  constructor(token?: string) {
    this.apiToken = token || process.env.REPLICATE_API_TOKEN;
  }

  isConfigured(): boolean {
    return Boolean(this.apiToken && this.apiToken.trim().length > 0);
  }

  async removeBackground(imageBuffer: Buffer, mimeType: string): Promise<BackgroundRemovalResult> {
    if (!this.isConfigured()) {
      throw new Error('REPLICATE_API_TOKEN tidak dikonfigurasi pada server.');
    }

    const base64Data = imageBuffer.toString('base64');
    const dataUri = `data:${mimeType};base64,${base64Data}`;

    // Create prediction on Replicate
    const createRes = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version: 'fb8af171cfa1616ddcf1242fa093f9c46eada5d5272b72c308eac89a103f217e', // RMBG-1.4
        input: { image: dataUri },
      }),
    });

    if (!createRes.ok) {
      const err = await createRes.text();
      throw new Error(`Replicate Error (HTTP ${createRes.status}): ${err.slice(0, 300)}`);
    }

    const prediction = await createRes.json();
    let pollUrl = prediction.urls.get;
    let resultUrl = '';

    // Poll until completed (max 30s)
    for (let i = 0; i < 15; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      const checkRes = await fetch(pollUrl, {
        headers: { Authorization: `Bearer ${this.apiToken}` },
      });
      const checkData = await checkRes.json();
      if (checkData.status === 'succeeded') {
        resultUrl = checkData.output;
        break;
      }
      if (checkData.status === 'failed' || checkData.status === 'canceled') {
        throw new Error(`Replicate prediction ${checkData.status}: ${checkData.error || 'Unknown error'}`);
      }
    }

    if (!resultUrl) throw new Error('Timeout menunggu hasil background removal Replicate.');

    const imgRes = await fetch(resultUrl);
    const transparentPngBuffer = Buffer.from(await imgRes.arrayBuffer());
    const meta = await sharp(transparentPngBuffer).metadata();

    return {
      transparentPngBuffer,
      width: meta.width || 800,
      height: meta.height || 800,
    };
  }
}
