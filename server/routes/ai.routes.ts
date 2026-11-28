import { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { dbGet, dbQuery } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { StorageService } from '../services/storage.service.js';
import { CopywritingService } from '../modules/ai/services/CopywritingService.js';
import { ProductVisionService } from '../modules/ai/services/ProductVisionService.js';
import { ImageProcessingService } from '../modules/ai/services/ImageProcessingService.js';
import { DesignAssistantService } from '../modules/ai/services/DesignAssistantService.js';
import { MarketingRecommendationService } from '../modules/ai/services/MarketingRecommendationService.js';

export const aiRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Format file tidak didukung. Harap unggah gambar JPG, PNG, atau WebP.'));
    }
  },
});

// ====================================================================
// GEMINI API CONNECTION TEST (Dev & Admin only)
// ====================================================================

aiRouter.get('/gemini/test', async (req: Request, res: Response): Promise<void> => {
  const isDev = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';
  const isAdmin = (req as any).user?.role === 'ADMIN';

  if (!isDev && !isAdmin) {
    res.status(403).json({
      success: false,
      message: 'Akses ditolak. Endpoint diagnostik Gemini hanya dapat diakses dalam mode development atau oleh Administrator.',
    });
    return;
  }

  const startTime = Date.now();
  try {
    const { GeminiLLMProvider } = await import('../modules/ai/providers/llm/gemini.llm.js');
    const { geminiConfig } = await import('../config/gemini.config.js');

    if (!geminiConfig.isConfigured()) {
      res.status(503).json({
        success: false,
        message: 'GEMINI_API_KEY belum dikonfigurasi pada environment server.',
        model: geminiConfig.primaryModel,
      });
      return;
    }

    const provider = new GeminiLLMProvider();
    const testResponse = await provider.generateText(
      'Halo Gemini! Katakan satu kalimat pendek bahwa sistem siap melayani UMKM Indonesia.'
    );
    const latencyMs = Date.now() - startTime;

    res.json({
      success: true,
      message: 'Koneksi Google Gemini API (@google/genai SDK) berhasil diverifikasi.',
      sdk: '@google/genai',
      configured: true,
      model: provider.model,
      fallback_model: geminiConfig.fallbackModel,
      latency_ms: latencyMs,
      sample_output: testResponse.trim(),
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    res.status(503).json({
      success: false,
      message: err.message || 'Gagal menghubungi Gemini API.',
      latency_ms: Date.now() - startTime,
    });
  }
});

// ====================================================================
// 1. AI COPYWRITING ENGINE
// ====================================================================

// POST /api/ai/copywriting/generate
aiRouter.post('/copywriting/generate', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const {
      productName,
      productCategory,
      productDescription,
      productAdvantages,
      targetAudience,
      marketingObjective,
      platform,
      tone,
      contentType,
      price,
    } = req.body;

    const business = await dbGet<{ business_name: string }>(
      'SELECT business_name FROM business_profiles WHERE user_id = ?',
      [userId]
    );

    const result = await CopywritingService.generate({
      userId,
      productName,
      productCategory,
      productDescription,
      productAdvantages,
      targetAudience,
      marketingObjective,
      platform,
      tone,
      contentType,
      price,
      businessName: business?.business_name,
    });

    res.json({
      success: true,
      message: 'Copywriting berhasil dirangkai oleh AI.',
      data: {
        provider: result.provider,
        model: result.model,
        isAiDemoMode: result.isFallback,
        results: result.data.variations,
        structured: result.data,
        creditsDeducted: result.creditsUsed,
      },
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal menghasilkan copywriting.' });
  }
});

// GET /api/ai/copywriting/history
aiRouter.get('/copywriting/history', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const history = await CopywritingService.getHistory(userId);
    res.json({ success: true, history });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/ai/copywriting/:id
aiRouter.get('/copywriting/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const item = await CopywritingService.getById(userId, id);
    res.json({ success: true, item });
  } catch (err: any) {
    res.status(404).json({ success: false, message: err.message });
  }
});

// PUT /api/ai/copywriting/:id
aiRouter.put('/copywriting/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { headline, caption, call_to_action } = req.body;
    const updated = await CopywritingService.update(userId, id, { headline, caption, call_to_action });
    res.json({ success: true, message: 'Konten copywriting berhasil diperbarui.', item: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// DELETE /api/ai/copywriting/:id
aiRouter.delete('/copywriting/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const result = await CopywritingService.delete(userId, id);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// ====================================================================
// 2. PRODUCT VISION ENGINE
// ====================================================================

// POST /api/ai/vision/analyze
aiRouter.post('/vision/analyze', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { imageUrl, mimeType } = req.body;

    if (!imageUrl) {
      res.status(400).json({ success: false, message: 'URL gambar produk wajib disertakan.' });
      return;
    }

    const result = await ProductVisionService.analyze({
      userId,
      imageUrl,
      mimeType,
    });

    res.json({
      success: true,
      message: 'Analisis visual produk berhasil diselesaikan.',
      data: result.data,
      provider: result.provider,
      model: result.model,
      creditsDeducted: result.creditsUsed,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal menganalisis visual produk.' });
  }
});

// ====================================================================
// 3. AI PRODUCT PHOTO STUDIO & IMAGE PROCESSING
// ====================================================================

// POST /api/ai/image/upload
aiRouter.post(
  '/image/upload',
  authMiddleware,
  upload.single('image'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, message: 'File gambar wajib diunggah.' });
        return;
      }

      const stored = await StorageService.saveFile(req.file, {
        category: 'product-image',
        maxSizeBytes: 10 * 1024 * 1024,
      });

      res.json({
        success: true,
        message: 'Foto produk berhasil diunggah dan disimpan.',
        imageUrl: stored.url,
        file: stored,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || 'Gagal mengunggah gambar.' });
    }
  }
);

// POST /api/ai/image/remove-background
aiRouter.post('/image/remove-background', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { imageUrl } = req.body;
    if (!imageUrl) {
      res.status(400).json({ success: false, message: 'URL gambar wajib disertakan.' });
      return;
    }

    const result = await ImageProcessingService.removeBackground(userId, imageUrl);
    res.json({
      success: true,
      message: 'Background berhasil dihapus menjadi transparan.',
      data: result,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal menghapus background.' });
  }
});

// POST /api/ai/image/replace-background
aiRouter.post('/image/replace-background', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { imageUrl, preset, customColor } = req.body;
    if (!imageUrl) {
      res.status(400).json({ success: false, message: 'URL gambar wajib disertakan.' });
      return;
    }

    const result = await ImageProcessingService.replaceBackground(userId, imageUrl, preset, customColor);
    res.json({
      success: true,
      message: 'Background berhasil diganti dengan suasana studio baru.',
      data: result,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal mengganti background.' });
  }
});

// POST /api/ai/image/enhance
aiRouter.post('/image/enhance', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { imageUrl, lighting, sharpness, saturation, preset } = req.body;
    if (!imageUrl) {
      res.status(400).json({ success: false, message: 'URL gambar wajib disertakan.' });
      return;
    }

    const result = await ImageProcessingService.enhance(userId, imageUrl, {
      lighting,
      sharpness,
      saturation,
      preset,
    });
    res.json({
      success: true,
      message: 'Visual gambar berhasil ditingkatkan ketajaman & pencahayaannya.',
      data: result,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal meningkatkan visual gambar.' });
  }
});

// POST /api/ai/image/process (Unified backward-compatible endpoint for App.tsx)
aiRouter.post('/image/process', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { imageUrl, action, preset, customColor, lighting, sharpness, saturation } = req.body;

    if (!imageUrl) {
      res.status(400).json({ success: false, message: 'URL gambar wajib disertakan.' });
      return;
    }

    const result = await ImageProcessingService.processImage({
      userId,
      imageUrl,
      action: action || 'all',
      preset,
      customColor,
      lighting: Number(lighting) || 100,
      sharpness: Number(sharpness) || 20,
      saturation: Number(saturation) || 100,
    });

    res.json({
      success: true,
      message: 'Visual foto produk berhasil diproses AI.',
      data: {
        provider: result.provider,
        isAiDemoMode: result.provider.includes('Sharp'),
        originalUrl: result.originalUrl,
        processedUrl: result.processedUrl,
        removedBackground: result.appliedAction === 'remove_background',
        appliedPreset: result.appliedPreset,
        customColor,
        lighting: result.lighting,
        creditsDeducted: result.creditsUsed,
        metadata: {
          processedAt: new Date().toISOString(),
          filters: `preset:${result.appliedPreset}, lighting:${result.lighting}%`,
        },
      },
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal memproses gambar.' });
  }
});

// GET /api/ai/image/jobs/:id
aiRouter.get('/image/jobs/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const job = await dbGet(
      'SELECT * FROM ai_generations WHERE id = ? AND user_id = ?',
      [req.params.id, userId]
    );
    if (!job) {
      res.status(404).json({ success: false, message: 'Pekerjaan pemrosesan gambar tidak ditemukan.' });
      return;
    }
    res.json({ success: true, job });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ====================================================================
// 4. AI DESIGN ASSISTANT
// ====================================================================

// POST /api/ai/design/recommend
aiRouter.post('/design/recommend', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const {
      businessCategory,
      productCategory,
      productImage,
      marketingObjective,
      promotionalMessage,
      brandIdentity,
      targetPlatform,
    } = req.body;

    const result = await DesignAssistantService.recommend({
      userId,
      businessCategory,
      productCategory,
      productImage,
      marketingObjective,
      promotionalMessage,
      brandIdentity,
      targetPlatform,
    });

    res.json({
      success: true,
      message: 'Rekomendasi desain promosi berhasil dihasilkan.',
      data: result.data,
      provider: result.provider,
      model: result.model,
      creditsDeducted: result.creditsUsed,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal menghasilkan rekomendasi desain.' });
  }
});

// ====================================================================
// 5. MARKETING RECOMMENDATION ENGINE
// ====================================================================

// POST /api/ai/marketing/recommend
aiRouter.post('/marketing/recommend', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { businessName, businessCategory, targetAudience, currentProducts } = req.body;

    const result = await MarketingRecommendationService.recommend({
      userId,
      businessName,
      businessCategory,
      targetAudience,
      currentProducts,
    });

    res.json({
      success: true,
      message: 'Rekomendasi strategi pemasaran berhasil dirumuskan.',
      data: result.data,
      provider: result.provider,
      model: result.model,
      creditsDeducted: result.creditsUsed,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal merumuskan strategi marketing.' });
  }
});

// POST /api/ai/marketing/content-ideas
aiRouter.post('/marketing/content-ideas', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { businessName, businessCategory, targetAudience, currentProducts } = req.body;

    const result = await MarketingRecommendationService.recommend({
      userId,
      businessName,
      businessCategory,
      targetAudience,
      currentProducts,
    });

    res.json({
      success: true,
      message: 'Ide konten mingguan berhasil disusun.',
      contentIdeas: result.data.weeklyContentIdeas,
      campaigns: result.data.promotionalCampaigns,
      creditsDeducted: result.creditsUsed,
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message || 'Gagal menyusun ide konten.' });
  }
});

// ====================================================================
// 6. AI AUDIT HISTORY
// ====================================================================

// GET /api/ai/history
aiRouter.get('/history', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const history = await dbQuery(
      `SELECT id, service_type, credits_used, status, provider_name, model_identifier, created_at
       FROM ai_generations WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      [userId]
    );
    res.json({ success: true, history });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/ai/history/:id
aiRouter.get('/history/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const item = await dbGet(
      'SELECT * FROM ai_generations WHERE id = ? AND user_id = ?',
      [req.params.id, userId]
    );
    if (!item) {
      res.status(404).json({ success: false, message: 'Log generasi AI tidak ditemukan.' });
      return;
    }
    res.json({ success: true, item });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
