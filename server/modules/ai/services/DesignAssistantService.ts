import { dbRun } from '../../../db/database.js';
import { CreditService, CREDIT_COSTS } from '../../../services/credit.service.js';
import { getLLMProvider } from '../providers/llm/index.js';
import { buildDesignRecommendPrompt } from '../prompts/design.prompts.js';
import type { DesignRecommendRequest, DesignRecommendResult } from '../types/ai.types.js';

export class DesignAssistantService {
  static async recommend(req: DesignRecommendRequest): Promise<{
    success: boolean;
    provider: string;
    model: string;
    creditsUsed: number;
    data: DesignRecommendResult;
    generationId: string;
  }> {
    const provider = getLLMProvider();
    const cost = CREDIT_COSTS.DESIGN_ASSISTANT;
    const now = new Date().toISOString();
    const genId = `gen_des_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Transaction-safe deduction of credits
    await CreditService.deductCredits(
      req.userId,
      cost,
      'AI Design Assistant Recommendation'
    );

    try {
      const { systemPrompt, userPrompt } = buildDesignRecommendPrompt(req);
      const raw = await provider.generateJSON<DesignRecommendResult>(userPrompt, { systemPrompt });

      const result: DesignRecommendResult = {
        recommendedDesignStyle: raw.recommendedDesignStyle || 'Clean Minimalist Studio',
        suggestedColorPalette: Array.isArray(raw.suggestedColorPalette)
          ? raw.suggestedColorPalette
          : ['#182B3A', '#7C9A83', '#F28C45', '#F8F5EF'],
        suggestedTypography: raw.suggestedTypography || 'DM Sans (Bold) + Inter (Clean)',
        recommendedLayout: raw.recommendedLayout || 'centered_hero',
        suggestedHeadline: raw.suggestedHeadline || 'Kualitas Pilihan untuk Kebutuhan Anda',
        suggestedCta: raw.suggestedCta || 'PESAN SEKARANG',
        recommendedTemplateCategory: raw.recommendedTemplateCategory || 'promo_diskon',
        tips: Array.isArray(raw.tips) ? raw.tips : ['Gunakan rasio 1:1 untuk feed Instagram.'],
      };

      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'design_assistant', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
        [
          genId,
          req.userId,
          JSON.stringify(req),
          JSON.stringify(result),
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
        creditsUsed: cost,
        data: result,
        generationId: genId,
      };
    } catch (err: any) {
      await CreditService.refundCredits(req.userId, cost, 'Design Assistant').catch(() => {});
      throw err;
    }
  }
}
