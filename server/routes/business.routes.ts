import { Router, type Request, type Response } from 'express';
import multer from 'multer';
import { dbGet, dbRun } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { StorageService } from '../services/storage.service.js';

export const businessRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB for logos
});

function isValidHexColor(color?: string): boolean {
  if (!color) return true;
  return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color);
}

// GET /api/business
businessRouter.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const business = await dbGet<any>(
      'SELECT * FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
      [userId]
    );

    let brand = null;
    if (business) {
      brand = await dbGet<any>('SELECT * FROM brand_settings WHERE business_id = ?', [business.id]);
    }

    res.json({ success: true, business, brand });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/business (create profile)
businessRouter.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const {
      business_name,
      business_category,
      business_description,
      description,
      target_audience,
      location,
      business_contact,
      whatsapp_number,
      whatsapp,
      social_media_links,
      instagram,
      tone,
    } = req.body;

    if (!business_name || !business_name.trim()) {
      res.status(400).json({ success: false, message: 'Nama bisnis wajib diisi.' });
      return;
    }

    const cleanName = business_name.trim();
    const cleanDesc = (business_description || description || '').trim();
    const cleanCat = business_category || 'Makanan & minuman';
    const slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || `biz-${Date.now()}`;
    const now = new Date().toISOString();
    const bizId = `biz_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

    await dbRun(
      `INSERT INTO business_profiles (
        id, user_id, business_name, business_slug, business_category,
        description, product_category, target_audience, location, business_contact,
        instagram, whatsapp, whatsapp_number, social_media_links, tone, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        bizId,
        userId,
        cleanName,
        slug,
        cleanCat,
        cleanDesc,
        cleanCat,
        target_audience || 'Semua kalangan',
        location || business_contact || 'Indonesia',
        business_contact || location || 'Indonesia',
        instagram || social_media_links || '',
        whatsapp || whatsapp_number || '',
        whatsapp_number || whatsapp || '',
        social_media_links || instagram || '',
        tone || 'Hangat, tulus, dan menenangkan',
        now,
        now,
      ]
    );

    const created = await dbGet('SELECT * FROM business_profiles WHERE id = ?', [bizId]);
    res.status(201).json({ success: true, message: 'Profil bisnis berhasil dibuat.', business: created });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/business (update profile)
businessRouter.put('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const {
      business_name,
      business_category,
      business_description,
      description,
      product_category,
      target_audience,
      location,
      business_contact,
      instagram,
      social_media_links,
      whatsapp,
      whatsapp_number,
      tone,
      logo_url,
      business_logo,
    } = req.body;

    if (!business_name || !business_name.trim()) {
      res.status(400).json({ success: false, message: 'Nama bisnis tidak boleh kosong.' });
      return;
    }

    const cleanName = business_name.trim();
    const cleanDesc = business_description !== undefined ? business_description : description;
    const cleanLogo = business_logo !== undefined ? business_logo : logo_url;
    const cleanLocation = location !== undefined ? location : business_contact;
    const cleanWA = whatsapp_number !== undefined ? whatsapp_number : whatsapp;
    const cleanSocial = social_media_links !== undefined ? social_media_links : instagram;
    const now = new Date().toISOString();

    const existing = await dbGet<any>(
      'SELECT id FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
      [userId]
    );

    if (existing) {
      await dbRun(
        `UPDATE business_profiles SET
          business_name = ?,
          business_category = COALESCE(?, business_category),
          description = COALESCE(?, description),
          product_category = COALESCE(?, product_category),
          target_audience = COALESCE(?, target_audience),
          location = COALESCE(?, location),
          business_contact = COALESCE(?, business_contact),
          instagram = COALESCE(?, instagram),
          social_media_links = COALESCE(?, social_media_links),
          whatsapp = COALESCE(?, whatsapp),
          whatsapp_number = COALESCE(?, whatsapp_number),
          tone = COALESCE(?, tone),
          logo_url = COALESCE(?, logo_url),
          updated_at = ?
         WHERE id = ?`,
        [
          cleanName,
          business_category || null,
          cleanDesc !== undefined ? cleanDesc : null,
          product_category || business_category || null,
          target_audience || null,
          cleanLocation || null,
          cleanLocation || null,
          cleanSocial || null,
          cleanSocial || null,
          cleanWA || null,
          cleanWA || null,
          tone || null,
          cleanLogo || null,
          now,
          existing.id,
        ]
      );
    } else {
      const bizId = `biz_${Date.now()}`;
      const baseSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'biz';
      let slug = baseSlug;
      const existingSlug = await dbGet('SELECT id FROM business_profiles WHERE business_slug = ?', [slug]);
      if (existingSlug) {
        slug = `${baseSlug}-${Math.random().toString(36).substring(2, 7)}`;
      }
      await dbRun(
        `INSERT INTO business_profiles (
          id, user_id, business_name, business_slug, business_category,
          description, target_audience, location, business_contact, instagram,
          whatsapp, whatsapp_number, social_media_links, tone, logo_url, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          bizId,
          userId,
          cleanName,
          slug,
          business_category || 'Makanan & minuman',
          cleanDesc || '',
          target_audience || 'Semua kalangan',
          cleanLocation || 'Indonesia',
          cleanLocation || 'Indonesia',
          cleanSocial || '',
          cleanWA || '',
          cleanWA || '',
          cleanSocial || '',
          tone || 'Hangat, tulus, dan menenangkan',
          cleanLogo || null,
          now,
          now,
        ]
      );
    }

    const updated = await dbGet<any>(
      'SELECT * FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
      [userId]
    );

    res.json({ success: true, message: 'Profil bisnis berhasil diperbarui.', business: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/business/logo (upload business logo)
businessRouter.post(
  '/logo',
  authMiddleware,
  upload.single('logo'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      if (!req.file) {
        res.status(400).json({ success: false, message: 'File logo wajib disertakan.' });
        return;
      }

      const stored = await StorageService.saveFile(req.file, {
        category: 'business-logo',
        maxSizeBytes: 2 * 1024 * 1024,
      });

      // Update business_profiles logo_url
      const business = await dbGet<{ id: string; logo_url: string }>(
        'SELECT id, logo_url FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
        [userId]
      );

      if (business) {
        // Delete previous logo if it was local
        if (business.logo_url) {
          await StorageService.deleteFile(business.logo_url);
        }
        await dbRun('UPDATE business_profiles SET logo_url = ?, updated_at = ? WHERE id = ?', [
          stored.url,
          new Date().toISOString(),
          business.id,
        ]);
      }

      res.json({
        success: true,
        message: 'Logo bisnis berhasil diunggah.',
        logo_url: stored.url,
        file: stored,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || 'Gagal mengunggah logo.' });
    }
  }
);

// GET /api/business/brand
businessRouter.get('/brand', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const business = await dbGet<{ id: string }>('SELECT id FROM business_profiles WHERE user_id = ?', [userId]);
    if (!business) {
      res.status(404).json({ success: false, message: 'Profil bisnis belum dibuat.' });
      return;
    }

    const rawBrand = await dbGet<any>('SELECT * FROM brand_settings WHERE business_id = ?', [business.id]);
    if (!rawBrand) {
      res.json({ success: true, brand: null });
      return;
    }
    const brand = {
      ...rawBrand,
      brand_slogan: rawBrand.slogan,
      brand_logo: rawBrand.brand_logo || rawBrand.logo_url,
      writing_tone: rawBrand.tone_voice,
    };
    res.json({ success: true, brand });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/business/brand
businessRouter.put('/brand', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const {
      brand_name,
      brand_logo,
      logo_url,
      primary_color,
      secondary_color,
      accent_color,
      secondary_colors,
      font_family,
      brand_slogan,
      slogan,
      writing_tone,
      tone_voice,
      brand_description,
    } = req.body;

    // Validate colors
    if (primary_color && !isValidHexColor(primary_color)) {
      res.status(400).json({ success: false, message: 'Format kode warna utama tidak valid (Gunakan format Hex, contoh: #7C9A83).' });
      return;
    }
    if (secondary_color && !isValidHexColor(secondary_color)) {
      res.status(400).json({ success: false, message: 'Format kode warna sekunder tidak valid.' });
      return;
    }
    if (accent_color && !isValidHexColor(accent_color)) {
      res.status(400).json({ success: false, message: 'Format kode warna aksen tidak valid.' });
      return;
    }

    const business = await dbGet<{ id: string; business_name: string }>(
      'SELECT id, business_name FROM business_profiles WHERE user_id = ? ORDER BY created_at ASC LIMIT 1',
      [userId]
    );

    if (!business) {
      res.status(404).json({ success: false, message: 'Profil bisnis belum dibuat.' });
      return;
    }

    const now = new Date().toISOString();
    const existingBrand = await dbGet<any>('SELECT id FROM brand_settings WHERE business_id = ?', [business.id]);

    const cleanSlogan = brand_slogan !== undefined ? brand_slogan : slogan;
    const cleanTone = writing_tone !== undefined ? writing_tone : tone_voice;
    const cleanLogo = brand_logo !== undefined ? brand_logo : logo_url;

    if (existingBrand) {
      await dbRun(
        `UPDATE brand_settings SET
          brand_name = COALESCE(?, brand_name),
          brand_logo = COALESCE(?, brand_logo),
          logo_url = COALESCE(?, logo_url),
          slogan = COALESCE(?, slogan),
          primary_color = COALESCE(?, primary_color),
          secondary_color = COALESCE(?, secondary_color),
          accent_color = COALESCE(?, accent_color),
          secondary_colors = COALESCE(?, secondary_colors),
          font_family = COALESCE(?, font_family),
          tone_voice = COALESCE(?, tone_voice),
          brand_description = COALESCE(?, brand_description),
          updated_at = ?
         WHERE business_id = ?`,
        [
          brand_name ? brand_name.trim() : null,
          cleanLogo || null,
          cleanLogo || null,
          cleanSlogan !== undefined ? cleanSlogan : null,
          primary_color || null,
          secondary_color || null,
          accent_color || null,
          secondary_colors ? JSON.stringify(secondary_colors) : null,
          font_family || null,
          cleanTone || null,
          brand_description !== undefined ? brand_description : null,
          now,
          business.id,
        ]
      );
    } else {
      await dbRun(
        `INSERT INTO brand_settings (
          id, business_id, brand_name, brand_logo, logo_url, slogan,
          primary_color, secondary_color, accent_color, secondary_colors,
          font_family, tone_voice, brand_description, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          `brand_${Date.now()}`,
          business.id,
          brand_name || business.business_name,
          cleanLogo || null,
          cleanLogo || null,
          cleanSlogan || 'Kualitas pilihan untuk harimu.',
          primary_color || '#7C9A83',
          secondary_color || '#182B3A',
          accent_color || '#F28C45',
          JSON.stringify(secondary_colors || ['#182B3A', '#F8F5EF', '#F28C45']),
          font_family || 'DM Sans',
          cleanTone || 'Hangat, tulus, dan menenangkan',
          brand_description || '',
          now,
        ]
      );
    }

    const rawBrand = await dbGet<any>('SELECT * FROM brand_settings WHERE business_id = ?', [business.id]);
    const updatedBrand = rawBrand ? {
      ...rawBrand,
      brand_slogan: rawBrand.slogan,
      brand_logo: rawBrand.brand_logo || rawBrand.logo_url,
      writing_tone: rawBrand.tone_voice,
    } : null;
    res.json({ success: true, message: 'Identitas brand berhasil disimpan.', brand: updatedBrand });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/business/brand/logo
businessRouter.post(
  '/brand/logo',
  authMiddleware,
  upload.single('logo'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.user!.id;
      if (!req.file) {
        res.status(400).json({ success: false, message: 'File logo brand wajib disertakan.' });
        return;
      }

      const stored = await StorageService.saveFile(req.file, {
        category: 'brand-logo',
        maxSizeBytes: 2 * 1024 * 1024,
      });

      const business = await dbGet<{ id: string }>('SELECT id FROM business_profiles WHERE user_id = ?', [userId]);
      if (business) {
        const brand = await dbGet<{ id: string; brand_logo: string }>(
          'SELECT id, brand_logo FROM brand_settings WHERE business_id = ?',
          [business.id]
        );
        if (brand && brand.brand_logo) {
          await StorageService.deleteFile(brand.brand_logo);
        }
        await dbRun(
          'UPDATE brand_settings SET brand_logo = ?, logo_url = ?, updated_at = ? WHERE business_id = ?',
          [stored.url, stored.url, new Date().toISOString(), business.id]
        );
      }

      res.json({
        success: true,
        message: 'Logo brand berhasil diunggah.',
        logo_url: stored.url,
        file: stored,
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || 'Gagal mengunggah logo brand.' });
    }
  }
);
