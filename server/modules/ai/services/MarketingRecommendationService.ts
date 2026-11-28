import { dbRun } from '../../../db/database.js';
import { CreditService, CREDIT_COSTS } from '../../../services/credit.service.js';
import { getLLMProvider } from '../providers/llm/index.js';
import { buildMarketingRecommendPrompt } from '../prompts/marketing.prompts.js';
import type { MarketingRecommendRequest, MarketingRecommendResult } from '../types/ai.types.js';

export class MarketingRecommendationService {
  static async recommend(req: MarketingRecommendRequest): Promise<{
    success: boolean;
    provider: string;
    model: string;
    creditsUsed: number;
    data: MarketingRecommendResult;
    generationId: string;
  }> {
    const provider = getLLMProvider();
    const cost = CREDIT_COSTS.MARKETING_RECOMMENDATION;
    const now = new Date().toISOString();
    const genId = `gen_mkt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Transaction-safe deduction of credits
    await CreditService.deductCredits(
      req.userId,
      cost,
      'AI Marketing Strategy Recommendation'
    );

    try {
      const { systemPrompt, userPrompt } = buildMarketingRecommendPrompt(req);
      const raw = await provider.generateJSON<MarketingRecommendResult>(userPrompt, { systemPrompt });

      const result: MarketingRecommendResult = {
        weeklyContentIdeas: Array.isArray(raw.weeklyContentIdeas) ? raw.weeklyContentIdeas : [],
        promotionalCampaigns: Array.isArray(raw.promotionalCampaigns) ? raw.promotionalCampaigns : [],
        productStorytellingAngles: Array.isArray(raw.productStorytellingAngles)
          ? raw.productStorytellingAngles
          : ['Dari tangan pengrajin lokal untuk kepuasan pelanggan.'],
        seasonalSuggestions: Array.isArray(raw.seasonalSuggestions)
          ? raw.seasonalSuggestions
          : ['Kampanye promo payday di awal bulan.'],
      };

      await dbRun(
        `INSERT INTO ai_generations (
          id, user_id, service_type, prompt_input, output_result,
          credits_used, status, provider_name, model_identifier, created_at
        ) VALUES (?, ?, 'marketing_recommendation', ?, ?, ?, 'SUCCESS', ?, ?, ?)`,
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
      await CreditService.refundCredits(req.userId, cost, 'Marketing Recommendation').catch(() => {});
      throw err;
    }
  }
}
