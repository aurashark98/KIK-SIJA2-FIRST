import fs from 'node:fs/promises';
import path from 'node:path';
import { dbRun } from '../../../db/database.js';
import { CreditService, CREDIT_COSTS } from '../../../services/credit.service.js';
import { StorageService } from '../../../services/storage.service.js';
import { getBackgroundRemovalProvider } from '../providers/background-removal/index.js';
import { getImageEnhancementProvider } from '../providers/image-enhancement/index.js';
import type { ImageProcessRequest, ImageProcessResult } from '../types/ai.types.js';

export class ImageProcessingService {
  /**
   * Helper to load image buffer from uploaded static URL
   */
  private static async loadImageBuffer(imageUrl: string): Promise<{ buffer: Buffer; mimeType: string }> {
    if (imageUrl.startsWith('/uploads/')) {
      // Relative upload path, e.g. /uploads/product-image/... or /uploads/...
      const cleanPath = imageUrl.replace(/^\/uploads\/?/, '');
      const fullPath = path.resolve(process.cwd(), 'server', 'uploads', cleanPath);
      const buffer = await fs.readFile(fullPath);
      let mimeType = 'image/jpeg';
      if (cleanPath.endsWith('.png')) mimeType = 'image/png';
      else if (cleanPath.endsWith('.webp')) mimeType = 'image/webp';
      return { buffer, mimeType };
    } else if (imageUrl.startsWith('http')) {
      const res = await fetch(imageUrl);
      if (!res.ok) throw new Error('Gagal mengunduh gambar dari URL.');
      const buffer = Buffer.from(await res.arrayBuffer());
      const mimeType = res.headers.get('content-type') || 'image/jpeg';
      return { buffer, mimeType };
    }
    throw new Error('Format path gambar tidak valid. Harus diawali dengan /uploads/ atau https://');
  }

  /**
   * Remove background from product image
   */
  static async removeBackground(userId: string, imageUrl: string): Promise<ImageProcessResult> {
    const cost = CREDIT_COSTS.BACKGROUND_REMOVAL;
    const now = new Date().toISOString();
    const genId = `gen_bg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    await CreditService.deductCredits(userId, cost, 'AI Background Removal');

    const bgProvider = getBackgroundRemovalProvider();
    try {
      const { buffer, mimeType } = await this.loadImageBuffer(imageUrl);
      const { transparentPngBuffer } = await bgProvider.removeBackground(buffer, mimeType);

      // Save output transparent PNG using StorageService
      const stored = await StorageService.saveFile(
        transparentPngBuffer,
        'image/png',
        `cutout-${Date.now()}.png`,
        'product-image'
      );

      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'background_removal', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
        [
          genId,
          userId,
          JSON.stringify({ imageUrl }),
          JSON.stringify({ processedUrl: stored.url }),
          cost,
          bgProvider.name,
          bgProvider.model,
          now,
        ]
      );

      return {
        originalUrl: imageUrl,
        processedUrl: stored.url,
        transparentUrl: stored.url,
        appliedAction: 'remove_background',
        appliedPreset: 'Transparent PNG',
        lighting: 100,
        provider: bgProvider.name,
        model: bgProvider.model,
        creditsUsed: cost,
        generationId: genId,
      };
    } catch (err: any) {
      await CreditService.refundCredits(userId, cost, 'Background Removal').catch(() => {});
      throw err;
    }
  }

  /**
   * Replace background with Studio Presets or Custom Solid Color
   */
  static async replaceBackground(
    userId: string,
    imageUrl: string,
    preset: string = 'Minimalist studio',
    customColor?: string
  ): Promise<ImageProcessResult> {
    const cost = CREDIT_COSTS.BACKGROUND_REPLACEMENT;
    const now = new Date().toISOString();
    const genId = `gen_bgrep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    await CreditService.deductCredits(userId, cost, `AI Background Replacement (${preset})`);

    const bgProvider = getBackgroundRemovalProvider();
    const enhanceProvider = getImageEnhancementProvider();

    try {
      const { buffer, mimeType } = await this.loadImageBuffer(imageUrl);
      // 1. Remove original background to get clean transparent subject
      const { transparentPngBuffer } = await bgProvider.removeBackground(buffer, mimeType);

      // 2. Determine background color based on preset or custom
      let targetColor = customColor || '#F8F5EF'; // Default Warm Cream
      if (preset === 'Minimalist studio') targetColor = '#F3F4F6';
      else if (preset === 'Natural environment') targetColor = '#EDF4EE'; // Soft sage
      else if (preset === 'Premium product studio') targetColor = '#182B3A'; // Deep Navy studio
      else if (preset === 'Food photography') targetColor = '#FFF9F0'; // Warm dining tone
      else if (preset === 'Fashion photography') targetColor = '#ECEAE6';
      else if (preset === 'Beauty and skincare') targetColor = '#FAF5F5';

      // 3. Composite subject onto clean studio canvas
      const compositedBuffer = await enhanceProvider.compositeBackground(transparentPngBuffer, {
        color: targetColor,
        width: 1080,
        height: 1080,
      });

      // 4. Save file
      const stored = await StorageService.saveFile(
        compositedBuffer,
        'image/png',
        `studio-${Date.now()}.png`,
        'product-image'
      );

      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'replace_background', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
        [
          genId,
          userId,
          JSON.stringify({ imageUrl, preset, targetColor }),
          JSON.stringify({ processedUrl: stored.url }),
          cost,
          `${bgProvider.name} + Sharp Composite`,
          bgProvider.model,
          now,
        ]
      );

      return {
        originalUrl: imageUrl,
        processedUrl: stored.url,
        appliedAction: 'replace_background',
        appliedPreset: preset,
        lighting: 100,
        provider: bgProvider.name,
        model: bgProvider.model,
        creditsUsed: cost,
        generationId: genId,
      };
    } catch (err: any) {
      await CreditService.refundCredits(userId, cost, 'Background Replacement').catch(() => {});
      throw err;
    }
  }

  /**
   * Real Sharp image enhancement (Lighting, Sharpness, Saturation, Studio Presets)
   */
  static async enhance(
    userId: string,
    imageUrl: string,
    options: { lighting?: number; sharpness?: number; saturation?: number; preset?: string } = {}
  ): Promise<ImageProcessResult> {
    const cost = CREDIT_COSTS.IMAGE_ENHANCEMENT;
    const now = new Date().toISOString();
    const genId = `gen_enh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    await CreditService.deductCredits(userId, cost, 'AI Image Enhancement');

    const enhanceProvider = getImageEnhancementProvider();

    try {
      const { buffer } = await this.loadImageBuffer(imageUrl);
      const enhanced = await enhanceProvider.enhance({
        imageBuffer: buffer,
        lighting: options.lighting ?? 105,
        sharpness: options.sharpness ?? 25,
        saturation: options.saturation ?? 102,
        preset: options.preset || 'Minimalist studio',
      });

      const stored = await StorageService.saveFile(
        enhanced.enhancedBuffer,
        'image/png',
        `enhanced-${Date.now()}.png`,
        'product-image'
      );

      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'image_enhancement', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
        [
          genId,
          userId,
          JSON.stringify({ imageUrl, options }),
          JSON.stringify({ processedUrl: stored.url, details: enhanced.appliedDetails }),
          cost,
          enhanceProvider.name,
          enhanceProvider.model,
          now,
        ]
      );

      return {
        originalUrl: imageUrl,
        processedUrl: stored.url,
        appliedAction: 'enhance',
        appliedPreset: options.preset || 'Minimalist studio',
        lighting: options.lighting ?? 105,
        enhancementDetails: {
          brightness: enhanced.appliedDetails.brightness,
          saturation: enhanced.appliedDetails.saturation,
          sharpness: enhanced.appliedDetails.sharpness,
          format: enhanced.appliedDetails.format,
          width: enhanced.width,
          height: enhanced.height,
        },
        provider: enhanceProvider.name,
        model: enhanceProvider.model,
        creditsUsed: cost,
        generationId: genId,
      };
    } catch (err: any) {
      await CreditService.refundCredits(userId, cost, 'Image Enhancement').catch(() => {});
      throw err;
    }
  }

  /**
   * Unified Image Studio Pipeline (Backward-compatible with existing App.tsx calls)
   */
  static async processImage(req: ImageProcessRequest): Promise<ImageProcessResult> {
    if (req.action === 'remove_background') {
      return await this.removeBackground(req.userId, req.imageUrl);
    }
    if (req.action === 'replace_background') {
      return await this.replaceBackground(req.userId, req.imageUrl, req.preset, req.customColor);
    }
    if (req.action === 'enhance') {
      return await this.enhance(req.userId, req.imageUrl, {
        lighting: req.lighting,
        sharpness: req.sharpness,
        saturation: req.saturation,
        preset: req.preset,
      });
    }

    // Default 'all': Enhance with Studio Preset and apply Lighting/Tone
    return await this.enhance(req.userId, req.imageUrl, {
      lighting: req.lighting,
      sharpness: req.sharpness,
      saturation: req.saturation,
      preset: req.preset,
    });
  }
}
