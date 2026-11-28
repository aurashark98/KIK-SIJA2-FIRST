import fs from 'node:fs/promises';
import path from 'node:path';
import { dbRun } from '../../../db/database.js';
import { CreditService, CREDIT_COSTS } from '../../../services/credit.service.js';
import { getVisionProvider } from '../providers/vision/index.js';
import type { VisionAnalyzeRequest, VisionServiceResponse } from '../types/ai.types.js';

export class ProductVisionService {
  static async analyze(req: VisionAnalyzeRequest): Promise<VisionServiceResponse> {
    if (!req.imageUrl && !req.imageBuffer) {
      throw new Error('URL atau file gambar produk wajib disertakan untuk analisis visual.');
    }

    const provider = getVisionProvider();
    const cost = CREDIT_COSTS.PRODUCT_VISION;
    const now = new Date().toISOString();
    const genId = `gen_vis_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Transaction-safe credit deduction
    await CreditService.deductCredits(
      req.userId,
      cost,
      'Product Vision Image Understanding'
    );

    try {
      let buffer: Buffer;
      let mimeType = req.mimeType || 'image/jpeg';

      if (req.imageBuffer) {
        buffer = req.imageBuffer;
      } else {
        // Resolve local file path or fetch remote
        if (req.imageUrl.startsWith('/uploads/')) {
          const localPath = path.resolve(process.cwd(), 'server', req.imageUrl.replace(/^\//, ''));
          buffer = await fs.readFile(localPath);
          if (localPath.endsWith('.png')) mimeType = 'image/png';
          else if (localPath.endsWith('.webp')) mimeType = 'image/webp';
        } else if (req.imageUrl.startsWith('http')) {
          const res = await fetch(req.imageUrl);
          if (!res.ok) throw new Error('Gagal mengunduh gambar dari URL yang diberikan.');
          buffer = Buffer.from(await res.arrayBuffer());
          mimeType = res.headers.get('content-type') || mimeType;
        } else {
          throw new Error('Format path atau URL gambar tidak dikenali.');
        }
      }

      // 2. Perform AI vision analysis
      const rawVision = await provider.analyzeImage(buffer, mimeType);

      const visionData: import('../types/ai.types.js').VisionStructuredResult = {
        likelyCategory: rawVision.likelyCategory || 'Produk UMKM',
        visibleProductType: rawVision.visibleProductType || 'Produk Dagang Siap Jual',
        dominantColors: Array.isArray(rawVision.dominantColors) && rawVision.dominantColors.length > 0
          ? rawVision.dominantColors
          : ['#182B3A', '#7C9A83'],
        visualCharacteristics: Array.isArray(rawVision.visualCharacteristics) && rawVision.visualCharacteristics.length > 0
          ? rawVision.visualCharacteristics
          : ['Pencahayaan produk terfokus dengan kontras jelas.'],
        suggestedMarketingAngles: Array.isArray(rawVision.suggestedMarketingAngles) && rawVision.suggestedMarketingAngles.length > 0
          ? rawVision.suggestedMarketingAngles
          : (Array.isArray((rawVision as any).marketingAngles) && (rawVision as any).marketingAngles.length > 0
              ? (rawVision as any).marketingAngles
              : ['Menonjolkan kualitas dan keunikan visual produk lokal']),
        suggestedAudience: rawVision.suggestedAudience || 'Konsumen umum dan pecinta produk lokal berkualitas',
        suggestedPhotographyStyle: rawVision.suggestedPhotographyStyle || 'Clean Studio Minimalist',
        confidence: typeof rawVision.confidence === 'number' ? rawVision.confidence : 0.9,
      };

      // 3. Persist to ai_generations
      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'product_vision', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
        [
          genId,
          req.userId,
          JSON.stringify({ imageUrl: req.imageUrl }),
          JSON.stringify(visionData),
          cost,
          provider.name,
          provider.model,
          now,
        ]
      );

      return {
        success: true,
        provider: provider.name,
        model: provider.model,
        isFallback: provider.name.includes('Heuristics'),
        creditsUsed: cost,
        data: visionData,
        generationId: genId,
      };
    } catch (err: any) {
      // Automatic refund on failure
      await CreditService.refundCredits(
        req.userId,
        cost,
        'Product Vision Analysis'
      ).catch(() => {});

      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, error_message, created_at
        ) VALUES (?, ?, 'product_vision', ?, ?, 0, 'FAILED', ?, ?, ?, ?)`,
        [
          genId,
          req.userId,
          JSON.stringify({ imageUrl: req.imageUrl }),
          null,
          provider.name,
          provider.model,
          err.message || 'Kesalahan vision AI',
          now,
        ]
      ).catch(() => {});

      throw err;
    }
  }
}
