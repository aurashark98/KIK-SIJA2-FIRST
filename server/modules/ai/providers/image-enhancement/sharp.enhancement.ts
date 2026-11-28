import sharp from 'sharp';
import type {
  ImageEnhancementOptions,
  ImageEnhancementProvider,
  ImageEnhancementResult,
} from './enhancement.interface.js';

export class SharpEnhancementProvider implements ImageEnhancementProvider {
  readonly name = 'Sharp Pro Studio Enhancement';
  readonly model = 'sharp-v0.35-dsp';

  async enhance(options: ImageEnhancementOptions): Promise<ImageEnhancementResult> {
    const { imageBuffer, lighting = 100, sharpness = 20, saturation = 100, preset = 'Minimalist studio' } = options;

    let pipeline = sharp(imageBuffer);
    const meta = await pipeline.metadata();
    const width = meta.width || 800;
    const height = meta.height || 800;

    // 1. Modulate brightness & saturation
    const brightnessFactor = Math.max(0.5, Math.min(1.8, lighting / 100));
    const saturationFactor = Math.max(0.5, Math.min(2.0, saturation / 100));

    pipeline = pipeline.modulate({
      brightness: brightnessFactor,
      saturation: saturationFactor,
    });

    // 2. Preset-specific studio color grading
    if (preset === 'Food photography') {
      pipeline = pipeline.modulate({ saturation: saturationFactor * 1.15, brightness: brightnessFactor * 1.05 });
    } else if (preset === 'Natural environment') {
      pipeline = pipeline.tint({ r: 245, g: 250, b: 242 });
    } else if (preset === 'Premium product studio') {
      pipeline = pipeline.linear(1.1, -10); // Contrast boost
    } else if (preset === 'Beauty and skincare') {
      pipeline = pipeline.modulate({ brightness: brightnessFactor * 1.08 });
    }

    // 3. Unsharp Mask for Crisp Product Definition
    if (sharpness > 0) {
      const sigma = 1.0 + (sharpness / 100) * 1.5;
      pipeline = pipeline.sharpen({
        sigma,
        m1: 1.0,
        m2: 2.0,
      });
    }

    const enhancedBuffer = await pipeline.png({ quality: 90 }).toBuffer();

    return {
      enhancedBuffer,
      width,
      height,
      appliedDetails: {
        brightness: brightnessFactor,
        saturation: saturationFactor,
        sharpness,
        preset,
        format: 'png',
      },
    };
  }

  async compositeBackground(
    foregroundPng: Buffer,
    background: Buffer | { color: string; width: number; height: number }
  ): Promise<Buffer> {
    const fgMeta = await sharp(foregroundPng).metadata();
    const width = fgMeta.width || 800;
    const height = fgMeta.height || 800;

    let bgBuffer: Buffer;
    if (Buffer.isBuffer(background)) {
      bgBuffer = await sharp(background).resize(width, height, { fit: 'cover' }).toBuffer();
    } else {
      // Solid color or gradient canvas
      bgBuffer = await sharp({
        create: {
          width,
          height,
          channels: 4,
          background: background.color || '#F8F5EF',
        },
      })
        .png()
        .toBuffer();
    }

    return await sharp(bgBuffer)
      .composite([{ input: foregroundPng, blend: 'over' }])
      .png()
      .toBuffer();
  }
}
