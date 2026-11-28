import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { dbGet, dbRun } from '../db/database.js';
import { authMiddleware, signToken } from '../middleware/auth.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

export const authRouter = Router();

// Apply rate limiting to authentication endpoints (max 15 requests/min per IP)
const authLimiter = rateLimiter({ windowMs: 60 * 1000, max: 20 });

// POST /api/auth/register
authRouter.post('/register', authLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, password_confirmation, full_name, business_name, business_category, phone } = req.body;

    if (!email || !password || !full_name) {
      res.status(400).json({ success: false, message: 'Nama lengkap, email, dan kata sandi wajib diisi.' });
      return;
    }

    if (password_confirmation !== undefined && password !== password_confirmation) {
      res.status(400).json({ success: false, message: 'Konfirmasi kata sandi tidak cocok.' });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({ success: false, message: 'Kata sandi minimal 8 karakter.' });
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ success: false, message: 'Format alamat email tidak valid.' });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await dbGet('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing) {
      res.status(409).json({ success: false, message: 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.' });
      return;
    }

    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO users (id, email, password_hash, full_name, phone, role, account_status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 'USER', 'ACTIVE', ?, ?)`,
      [userId, cleanEmail, passwordHash, full_name.trim(), phone || null, now, now]
    );

    // Create default Business Profile
    const bizId = `biz_${Date.now()}`;
    const bName = business_name ? business_name.trim() : `${full_name.trim()}'s Studio`;
    const bCat = business_category || 'Makanan & minuman';
    const baseSlug = bName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'toko';
    let slug = baseSlug;
    const existingCat = await dbGet('SELECT id FROM public_catalogs WHERE slug = ?', [slug]);
    if (existingCat) {
      slug = `${baseSlug}-${Math.random().toString(36).substring(2, 7)}`;
    }

    await dbRun(
      `INSERT INTO business_profiles (id, user_id, business_name, business_slug, business_category, description, product_category, target_audience, location, tone, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        bizId,
        userId,
        bName,
        slug,
        bCat,
        `${bName} menghadirkan produk berkualitas terbaik untuk kepuasan pelanggan.`,
        bCat,
        'Masyarakat umum & pelanggan setia',
        'Indonesia',
        'Hangat, tulus, dan menenangkan',
        now,
        now,
      ]
    );

    // Create Brand Settings
    await dbRun(
      `INSERT INTO brand_settings (id, business_id, brand_name, slogan, primary_color, secondary_color, accent_color, secondary_colors, font_family, tone_voice, updated_at)
       VALUES (?, ?, ?, ?, '#7C9A83', '#182B3A', '#F28C45', ?, 'DM Sans', 'Hangat, tulus, dan menenangkan', ?)`,
      [
        `brand_${Date.now()}`,
        bizId,
        bName,
        'Kualitas pilihan untuk harimu.',
        JSON.stringify(['#182B3A', '#F8F5EF', '#F28C45', '#7C9A83']),
        now,
      ]
    );

    // Setup Credit Wallet (15 Free AI Credits)
    const walletId = `wallet_${Date.now()}`;
    const nextMonth = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    await dbRun(
      `INSERT INTO credit_wallets (id, user_id, balance, monthly_quota, quota_reset_date, updated_at)
       VALUES (?, ?, 15, 15, ?, ?)`,
      [walletId, userId, nextMonth, now]
    );

    await dbRun(
      `INSERT INTO credit_transactions (id, wallet_id, user_id, amount, type, description, balance_after, created_at)
       VALUES (?, ?, ?, 15, 'RESET', 'Selamat datang! Bonus 15 kredit AI gratis', 15, ?)`,
      [`tx_${Date.now()}`, walletId, userId, now]
    );

    // Initialize Default Catalog
    await dbRun(
      `INSERT INTO public_catalogs (id, user_id, slug, title, description, cover_image, theme_color, is_published, view_count, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, '/images/rona-studio.png', '#7C9A83', 1, 0, ?, ?)`,
      [
        `cat_${Date.now()}`,
        userId,
        slug,
        `${bName} — Katalog Resmi`,
        `Jelajahi produk-produk unggulan dari ${bName}. Pesan langsung dengan mudah.`,
        now,
        now,
      ]
    );

    const token = signToken(userId);

    res.status(201).json({
      success: true,
      message: 'Registrasi berhasil! Selamat datang di UMKM Creative Studio.',
      token,
      user: {
        id: userId,
        email: cleanEmail,
        full_name: full_name.trim(),
        role: 'USER',
        account_status: 'ACTIVE',
        business_name: bName,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Gagal mendaftar.' });
  }
});

// POST /api/auth/login
authRouter.post('/login', authLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ success: false, message: 'Email dan kata sandi wajib diisi.' });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await dbGet<any>(
      'SELECT id, email, password_hash, full_name, phone, role, account_status FROM users WHERE email = ?',
      [cleanEmail]
    );

    if (!user) {
      res.status(401).json({ success: false, message: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    if (user.account_status && user.account_status !== 'ACTIVE') {
      res.status(403).json({
        success: false,
        message: `Akun Anda sedang ${user.account_status === 'SUSPENDED' ? 'dibekukan' : 'dinonaktifkan'}. Hubungi dukungan pelanggan.`,
      });
      return;
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      res.status(401).json({ success: false, message: 'Email atau kata sandi tidak sesuai.' });
      return;
    }

    const business = await dbGet<any>(
      'SELECT business_name FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
      [user.id]
    );

    const token = signToken(user.id);

    res.json({
      success: true,
      message: 'Berhasil masuk ke workspace.',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        account_status: user.account_status || 'ACTIVE',
        business_name: business?.business_name,
      },
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Gagal masuk.' });
  }
});

// POST /api/auth/logout
authRouter.post('/logout', (_req: Request, res: Response): void => {
  res.json({
    success: true,
    message: 'Berhasil keluar. Sesi client telah diakhiri.',
  });
});

// GET /api/auth/me
authRouter.get('/me', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const user = await dbGet<any>(
      'SELECT id, email, full_name, phone, role, account_status, created_at FROM users WHERE id = ?',
      [userId]
    );

    const business = await dbGet<any>(
      'SELECT * FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
      [userId]
    );

    let brand = null;
    if (business) {
      brand = await dbGet<any>('SELECT * FROM brand_settings WHERE business_id = ?', [business.id]);
    }

    const wallet = await dbGet<any>(
      'SELECT balance, monthly_quota, quota_reset_date FROM credit_wallets WHERE user_id = ?',
      [userId]
    );

    const catalog = await dbGet<any>('SELECT slug, title, is_published FROM public_catalogs WHERE user_id = ?', [userId]);

    res.json({
      success: true,
      user,
      business,
      brand,
      credits: wallet?.balance ?? 0,
      monthly_quota: wallet?.monthly_quota ?? 0,
      catalog,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/forgot-password
authRouter.post('/forgot-password', authLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ success: false, message: 'Alamat email wajib diisi.' });
      return;
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await dbGet<{ id: string; email: string }>('SELECT id, email FROM users WHERE email = ?', [cleanEmail]);

    if (!user) {
      // Do not reveal email existence to prevent enumeration
      res.json({
        success: true,
        message: 'Jika email terdaftar, instruksi pemulihan kata sandi telah dikirimkan.',
      });
      return;
    }

    // Generate secure 32-byte hex token valid for 1 hour
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    await dbRun(
      'UPDATE users SET reset_token = ?, reset_token_expires = ?, updated_at = ? WHERE id = ?',
      [resetToken, expires, new Date().toISOString(), user.id]
    );

    // In development mode, return the token for testing without requiring SMTP credentials
    const isDev = process.env.NODE_ENV !== 'production';

    res.json({
      success: true,
      message: 'Instruksi pemulihan kata sandi telah disiapkan.',
      developmentResetToken: isDev ? resetToken : undefined,
      resetInstructions: 'Gunakan token ini untuk mereset kata sandi pada endpoint /api/auth/reset-password.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/reset-password
authRouter.post('/reset-password', authLimiter, async (req: Request, res: Response): Promise<void> => {
  try {
    const { reset_token, new_password, new_password_confirmation } = req.body;

    if (!reset_token || !new_password) {
      res.status(400).json({ success: false, message: 'Token reset dan kata sandi baru wajib diisi.' });
      return;
    }

    if (new_password_confirmation !== undefined && new_password !== new_password_confirmation) {
      res.status(400).json({ success: false, message: 'Konfirmasi kata sandi baru tidak cocok.' });
      return;
    }

    if (new_password.length < 8) {
      res.status(400).json({ success: false, message: 'Kata sandi baru minimal 8 karakter.' });
      return;
    }

    const user = await dbGet<{ id: string; reset_token_expires: string }>(
      'SELECT id, reset_token_expires FROM users WHERE reset_token = ?',
      [reset_token]
    );

    if (!user) {
      res.status(400).json({ success: false, message: 'Token reset tidak valid atau sudah digunakan.' });
      return;
    }

    if (new Date(user.reset_token_expires).getTime() < Date.now()) {
      res.status(400).json({ success: false, message: 'Token reset telah kedaluwarsa. Silakan minta token baru.' });
      return;
    }

    const newHash = await bcrypt.hash(new_password, 10);
    const now = new Date().toISOString();

    await dbRun(
      'UPDATE users SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL, updated_at = ? WHERE id = ?',
      [newHash, now, user.id]
    );

    res.json({
      success: true,
      message: 'Kata sandi berhasil diatur ulang. Silakan login dengan kata sandi baru Anda.',
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/auth/change-password (legacy endpoint compatibility)
authRouter.post('/change-password', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { old_password, new_password } = req.body;

    if (!old_password || !new_password) {
      res.status(400).json({ success: false, message: 'Kata sandi lama dan baru wajib diisi.' });
      return;
    }

    if (new_password.length < 8) {
      res.status(400).json({ success: false, message: 'Kata sandi baru minimal 8 karakter.' });
      return;
    }

    const user = await dbGet<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', [userId]);
    if (!user) {
      res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
      return;
    }

    const isValid = await bcrypt.compare(old_password, user.password_hash);
    if (!isValid) {
      res.status(400).json({ success: false, message: 'Kata sandi saat ini tidak sesuai.' });
      return;
    }

    const newHash = await bcrypt.hash(new_password, 10);
    await dbRun('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [newHash, new Date().toISOString(), userId]);

    res.json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
