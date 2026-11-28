import { Router, type Request, type Response } from 'express';
import { dbQuery } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { CreditService } from '../services/credit.service.js';

export const creditsRouter = Router();

// GET /api/credits
creditsRouter.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const wallet = await CreditService.getWallet(userId);
    res.json({ success: true, wallet });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/credits/transactions
creditsRouter.get('/transactions', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const transactions = await dbQuery(
      'SELECT id, amount, type, description, balance_after, created_at FROM credit_transactions WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
      [userId]
    );
    res.json({ success: true, transactions });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/credits/plans
creditsRouter.get('/plans', async (_req: Request, res: Response): Promise<void> => {
  try {
    const plans = await dbQuery(
      'SELECT id, slug, name, price, period, monthly_credits, features_json FROM subscription_plans WHERE is_active = 1'
    );
    const parsed = plans.map((p) => ({
      ...p,
      features: JSON.parse(p.features_json || '[]'),
    }));
    res.json({ success: true, plans: parsed });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
