import { Router, type Request, type Response } from 'express';
import { dbGet, dbQuery, dbRun } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';

export const productsRouter = Router();

// GET /api/products
productsRouter.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const products = await dbQuery(
      'SELECT * FROM products WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    res.json({ success: true, products });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/products/upload-image
productsRouter.post(
  '/upload-image',
  authMiddleware,
  uploadMiddleware.single('image'),
  async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.file) {
        res.status(400).json({ success: false, message: 'File gambar tidak ditemukan.' });
        return;
      }

      const imageUrl = `/uploads/${req.file.filename}`;
      res.json({
        success: true,
        imageUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
      });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
);

// POST /api/products
productsRouter.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { name, description, price, category, image_url, status } = req.body;

    if (!name || !category) {
      res.status(400).json({ success: false, message: 'Nama produk dan kategori wajib diisi.' });
      return;
    }

    const numPrice = Number(price) || 0;
    const formattedPrice = `Rp ${numPrice.toLocaleString('id-ID')}`;
    const prodId = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO products (id, user_id, name, description, price, formatted_price, category, status, image_url, is_featured, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        prodId,
        userId,
        name.trim(),
        description || '',
        numPrice,
        formattedPrice,
        category,
        status || 'ACTIVE',
        image_url || '/images/rona-studio.png',
        now,
        now,
      ]
    );

    const created = await dbGet('SELECT * FROM products WHERE id = ?', [prodId]);
    res.status(201).json({ success: true, message: 'Produk berhasil ditambahkan.', product: created });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/products/:id
productsRouter.put('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;
    const { name, description, price, category, image_url, status } = req.body;

    const existing = await dbGet('SELECT id FROM products WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Produk tidak ditemukan atau bukan milik Anda.' });
      return;
    }

    const numPrice = price !== undefined ? Number(price) : undefined;
    const formattedPrice = numPrice !== undefined ? `Rp ${numPrice.toLocaleString('id-ID')}` : undefined;
    const now = new Date().toISOString();

    await dbRun(
      `UPDATE products SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        price = COALESCE(?, price),
        formatted_price = COALESCE(?, formatted_price),
        category = COALESCE(?, category),
        status = COALESCE(?, status),
        image_url = COALESCE(?, image_url),
        updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [
        name ? name.trim() : null,
        description !== undefined ? description : null,
        numPrice !== undefined ? numPrice : null,
        formattedPrice || null,
        category || null,
        status || null,
        image_url || null,
        now,
        id,
        userId,
      ]
    );

    const updated = await dbGet('SELECT * FROM products WHERE id = ?', [id]);
    res.json({ success: true, message: 'Produk berhasil diperbarui.', product: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/products/:id
productsRouter.delete('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const existing = await dbGet('SELECT id FROM products WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Produk tidak ditemukan atau bukan milik Anda.' });
      return;
    }

    await dbRun('DELETE FROM products WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ success: true, message: 'Produk berhasil dihapus.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
