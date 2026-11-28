import { Router, type Request, type Response } from 'express';
import { dbGet, dbQuery, dbRun } from '../db/database.js';
import { authMiddleware, requireAdmin } from '../middleware/auth.js';
import { CreditService } from '../services/credit.service.js';

export const adminRouter = Router();

// All endpoints in adminRouter require Authentication and ADMIN role
adminRouter.use(authMiddleware);
adminRouter.use(requireAdmin);

// GET /api/admin/analytics
adminRouter.get('/analytics', async (_req: Request, res: Response): Promise<void> => {
  try {
    const userCount = await dbGet<{ count: number }>('SELECT COUNT(*) as count FROM users');
    const productCount = await dbGet<{ count: number }>('SELECT COUNT(*) as count FROM products');
    const projectCount = await dbGet<{ count: number }>('SELECT COUNT(*) as count FROM projects');
    const aiCount = await dbGet<{ count: number }>('SELECT COUNT(*) as count FROM ai_generations');
    const catalogViews = await dbGet<{ total: number }>('SELECT COALESCE(SUM(view_count), 0) as total FROM public_catalogs');
    const creditsUsed = await dbGet<{ total: number }>('SELECT COALESCE(SUM(amount), 0) as total FROM credit_transactions WHERE type = "DEBIT"');

    res.json({
      success: true,
      analytics: {
        totalUsers: userCount?.count || 0,
        totalProducts: productCount?.count || 0,
        totalProjects: projectCount?.count || 0,
        totalAiGenerations: aiCount?.count || 0,
        totalCatalogViews: catalogViews?.total || 0,
        totalCreditsConsumed: creditsUsed?.total || 0,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/users
adminRouter.get('/users', async (_req: Request, res: Response): Promise<void> => {
  try {
    const users = await dbQuery(`
      SELECT
        u.id, u.email, u.full_name, u.phone, u.role, u.created_at,
        b.business_name, b.business_category, b.location,
        w.balance as credit_balance, w.monthly_quota,
        (SELECT COUNT(*) FROM products p WHERE p.user_id = u.id) as product_count,
        (SELECT COUNT(*) FROM projects pr WHERE pr.user_id = u.id) as project_count
      FROM users u
      LEFT JOIN business_profiles b ON b.user_id = u.id
      LEFT JOIN credit_wallets w ON w.user_id = u.id
      ORDER BY u.created_at DESC
    `);

    res.json({ success: true, users });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/ai-usage
adminRouter.get('/ai-usage', async (_req: Request, res: Response): Promise<void> => {
  try {
    const usage = await dbQuery(`
      SELECT
        service_type,
        COUNT(*) as total_calls,
        SUM(credits_used) as total_credits
      FROM ai_generations
      GROUP BY service_type
    `);

    const recentGenerations = await dbQuery(`
      SELECT
        g.id, g.service_type, g.credits_used, g.status, g.created_at,
        u.full_name, u.email
      FROM ai_generations g
      JOIN users u ON u.id = g.user_id
      ORDER BY g.created_at DESC
      LIMIT 25
    `);

    res.json({ success: true, usage, recentGenerations });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/admin/credits/adjust
adminRouter.post('/credits/adjust', async (req: Request, res: Response): Promise<void> => {
  try {
    const { target_user_id, amount, reason } = req.body;
    if (!target_user_id || amount === undefined) {
      res.status(400).json({ success: false, message: 'Target user dan jumlah kredit harus diisi.' });
      return;
    }

    const numAmount = Number(amount);
    const targetUser = await dbGet('SELECT id, full_name FROM users WHERE id = ?', [target_user_id]);
    if (!targetUser) {
      res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
      return;
    }

    const result = await CreditService.addCredits(
      target_user_id,
      numAmount,
      'ADMIN_ADJUST',
      reason || `Penyesuaian saldo oleh Administrator (${req.user!.full_name})`
    );

    res.json({
      success: true,
      message: `Saldo kredit ${targetUser.full_name} berhasil disesuaikan. Saldo baru: ${result.balanceAfter}`,
      balanceAfter: result.balanceAfter,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/admin/plans
adminRouter.get('/plans', async (_req: Request, res: Response): Promise<void> => {
  try {
    const plans = await dbQuery('SELECT * FROM subscription_plans ORDER BY price ASC');
    res.json({ success: true, plans });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/admin/plans/:id
adminRouter.put('/plans/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, price, monthly_credits, is_active } = req.body;

    await dbRun(
      `UPDATE subscription_plans SET
        name = COALESCE(?, name),
        price = COALESCE(?, price),
        monthly_credits = COALESCE(?, monthly_credits),
        is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [name || null, price !== undefined ? Number(price) : null, monthly_credits !== undefined ? Number(monthly_credits) : null, is_active !== undefined ? (is_active ? 1 : 0) : null, id]
    );

    res.json({ success: true, message: 'Paket langganan berhasil diperbarui.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
