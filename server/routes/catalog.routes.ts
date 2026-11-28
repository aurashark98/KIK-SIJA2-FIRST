import { Router, type Request, type Response } from 'express';
import { dbGet, dbQuery, dbRun } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const catalogRouter = Router();

// GET /api/catalog/my
catalogRouter.get('/my', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    let catalog = await dbGet('SELECT * FROM public_catalogs WHERE user_id = ?', [userId]);

    if (!catalog) {
      const biz = await dbGet<{ business_name: string }>('SELECT business_name FROM business_profiles WHERE user_id = ?', [userId]);
      const name = biz?.business_name || 'Toko Saya';
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `toko-${Date.now().toString(36)}`;
      const now = new Date().toISOString();

      await dbRun(
        `INSERT INTO public_catalogs (id, user_id, slug, title, description, cover_image, theme_color, is_published, view_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, '/images/rona-studio.png', '#7C9A83', 1, 0, ?, ?)`,
        [`cat_${Date.now()}`, userId, slug, `${name} — Katalog Resmi`, `Katalog resmi ${name}`, now, now]
      );
      catalog = await dbGet('SELECT * FROM public_catalogs WHERE user_id = ?', [userId]);
    }

    const products = await dbQuery(
      'SELECT * FROM products WHERE user_id = ? AND status = "ACTIVE" ORDER BY is_featured DESC, created_at DESC',
      [userId]
    );

    res.json({ success: true, catalog, products });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/catalog/my
catalogRouter.put('/my', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { slug, title, description, cover_image, theme_color, whatsapp_number, is_published } = req.body;

    const existing = await dbGet<{ id: string }>('SELECT id FROM public_catalogs WHERE user_id = ?', [userId]);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Katalog belum dibuat.' });
      return;
    }

    if (slug) {
      const slugClash = await dbGet(
        'SELECT id FROM public_catalogs WHERE slug = ? AND user_id != ?',
        [slug.toLowerCase().trim(), userId]
      );
      if (slugClash) {
        res.status(400).json({ success: false, message: 'Alamat tautan katalog (slug) sudah digunakan bisnis lain.' });
        return;
      }
    }

    const now = new Date().toISOString();
    await dbRun(
      `UPDATE public_catalogs SET
        slug = COALESCE(?, slug),
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        cover_image = COALESCE(?, cover_image),
        theme_color = COALESCE(?, theme_color),
        whatsapp_number = COALESCE(?, whatsapp_number),
        is_published = COALESCE(?, is_published),
        updated_at = ?
       WHERE user_id = ?`,
      [
        slug ? slug.toLowerCase().trim() : null,
        title || null,
        description !== undefined ? description : null,
        cover_image || null,
        theme_color || null,
        whatsapp_number || null,
        is_published !== undefined ? (is_published ? 1 : 0) : null,
        now,
        userId,
      ]
    );

    const updated = await dbGet('SELECT * FROM public_catalogs WHERE user_id = ?', [userId]);
    res.json({ success: true, message: 'Pengaturan katalog berhasil disimpan.', catalog: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/catalog/public/:slug (Unauthenticated public view)
catalogRouter.get('/public/:slug', async (req: Request, res: Response): Promise<void> => {
  try {
    const { slug } = req.params;
    const catalog = await dbGet<any>('SELECT * FROM public_catalogs WHERE slug = ?', [slug]);

    if (!catalog || !catalog.is_published) {
      res.status(404).json({ success: false, message: 'Katalog tidak ditemukan atau sedang dinonaktifkan.' });
      return;
    }

    // Increment view counter
    await dbRun('UPDATE public_catalogs SET view_count = view_count + 1 WHERE id = ?', [catalog.id]);

    const business = await dbGet(
      'SELECT business_name, business_category, description, location, logo_url, instagram, whatsapp FROM business_profiles WHERE user_id = ?',
      [catalog.user_id]
    );

    const brand = await dbGet(
      'SELECT primary_color, secondary_colors, slogan FROM brand_settings WHERE business_id = (SELECT id FROM business_profiles WHERE user_id = ?)',
      [catalog.user_id]
    );

    const products = await dbQuery(
      'SELECT id, name, description, price, formatted_price, category, image_url FROM products WHERE user_id = ? AND status = "ACTIVE" ORDER BY is_featured DESC, created_at DESC',
      [catalog.user_id]
    );

    res.json({
      success: true,
      catalog: {
        ...catalog,
        view_count: catalog.view_count + 1,
      },
      business,
      brand,
      products,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
