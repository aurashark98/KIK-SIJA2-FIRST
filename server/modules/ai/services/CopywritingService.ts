import { dbGet, dbQuery, dbRun } from '../../../db/database.js';
import { CreditService, CREDIT_COSTS } from '../../../services/credit.service.js';
import { getLLMProvider } from '../providers/llm/index.js';
import { buildCopywritingPrompt } from '../prompts/copywriting.prompts.js';
import { AIValidator } from '../validators/ai.validator.js';
import type {
  CopywritingGenerateRequest,
  CopywritingServiceResponse,
} from '../types/ai.types.js';

export class CopywritingService {
  /**
   * Generate structured marketing copy across platforms and formulas
   */
  static async generate(req: CopywritingGenerateRequest): Promise<CopywritingServiceResponse> {
    const validation = AIValidator.validateCopywritingInput(req);
    if (!validation.valid) {
      throw new Error(validation.error || 'Input copywriting tidak valid.');
    }

    const provider = getLLMProvider();
    const cost = CREDIT_COSTS.COPYWRITING;
    const now = new Date().toISOString();
    const genId = `gen_copy_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Transaction-safe deduction of credits
    await CreditService.deductCredits(
      req.userId,
      cost,
      `AI Copywriting (${req.platform || 'Instagram'} - ${req.productName})`
    );

    try {
      const { systemPrompt, userPrompt } = buildCopywritingPrompt(req);
      const rawResult = await provider.generateJSON(userPrompt, { systemPrompt });
      const structuredData = AIValidator.validateCopywritingOutput(rawResult);

      // 2. Persist to ai_generations
      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'copywriting', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
        [
          genId,
          req.userId,
          JSON.stringify(req),
          JSON.stringify(structuredData),
          cost,
          provider.name,
          provider.model,
          now,
        ]
      );

      // 3. Persist to generated_contents table for easy user history and reuse
      const contentId = `gc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      await dbRun(
        `INSERT INTO generated_contents (
          id, user_id, title, product_name, platform, tone, objective,
          target_audience, headline, caption, hashtags_json, call_to_action,
          results_json, version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          contentId,
          req.userId,
          `${req.productName} (${req.platform || 'Instagram'})`,
          req.productName,
          req.platform || 'Instagram',
          req.tone || 'Friendly',
          req.marketingObjective || 'Promosi Penjualan',
          req.targetAudience || 'Konsumen Umum',
          structuredData.headline,
          structuredData.caption,
          JSON.stringify(structuredData.hashtags),
          structuredData.callToAction,
          JSON.stringify(structuredData.variations),
          now,
          now,
        ]
      );

      return {
        success: true,
        provider: provider.name,
        model: provider.model,
        isFallback: provider.name.includes('Deterministic'),
        creditsUsed: cost,
        data: structuredData,
        generationId: genId,
      };
    } catch (err: any) {
      // 4. Safe automatic credit refund on processing failure
      await CreditService.refundCredits(
        req.userId,
        cost,
        `AI Copywriting (${req.productName})`
      ).catch(() => {});

      // Record failed attempt in ai_generations for audit
      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, error_message, created_at
        ) VALUES (?, ?, 'copywriting', ?, ?, 0, 'FAILED', ?, ?, ?, ?)`,
        [
          genId,
          req.userId,
          JSON.stringify(req),
          null,
          provider.name,
          provider.model,
          err.message || 'Kesalahan pemrosesan AI',
          now,
        ]
      ).catch(() => {});

      throw err;
    }
  }

  static async getHistory(userId: string) {
    return await dbQuery(
      'SELECT * FROM generated_contents WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );
  }

  static async getById(userId: string, id: string) {
    const item = await dbGet(
      'SELECT * FROM generated_contents WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    if (!item) throw new Error('Konten copywriting tidak ditemukan atau tidak memiliki hak akses.');
    return item;
  }

  static async update(userId: string, id: string, updates: { headline?: string; caption?: string; call_to_action?: string }) {
    await this.getById(userId, id);
    const now = new Date().toISOString();
    await dbRun(
      `UPDATE generated_contents SET
        headline = COALESCE(?, headline),
        caption = COALESCE(?, caption),
        call_to_action = COALESCE(?, call_to_action),
        updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [updates.headline || null, updates.caption || null, updates.call_to_action || null, now, id, userId]
    );
    return await this.getById(userId, id);
  }

  static async delete(userId: string, id: string) {
    await this.getById(userId, id);
    await dbRun('DELETE FROM generated_contents WHERE id = ? AND user_id = ?', [id, userId]);
    return { success: true, message: 'Konten copywriting berhasil dihapus.' };
  }
}
