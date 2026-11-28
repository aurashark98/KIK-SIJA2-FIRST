import bcrypt from 'bcryptjs';
import { Router, type Request, type Response } from 'express';
import { dbGet, dbRun } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const usersRouter = Router();

// GET /api/users/me
usersRouter.get('/me', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const user = await dbGet<any>(
      'SELECT id, email, full_name, phone, role, account_status, created_at, updated_at FROM users WHERE id = ?',
      [userId]
    );

    if (!user) {
      res.status(404).json({ success: false, message: 'Data pengguna tidak ditemukan.' });
      return;
    }

    res.json({ success: true, user });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/users/me
usersRouter.put('/me', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { full_name, phone } = req.body;

    if (!full_name || !full_name.trim()) {
      res.status(400).json({ success: false, message: 'Nama lengkap tidak boleh kosong.' });
      return;
    }

    const now = new Date().toISOString();
    await dbRun(
      'UPDATE users SET full_name = ?, phone = COALESCE(?, phone), updated_at = ? WHERE id = ?',
      [full_name.trim(), phone !== undefined ? phone : null, now, userId]
    );

    const updated = await dbGet<any>(
      'SELECT id, email, full_name, phone, role, account_status, updated_at FROM users WHERE id = ?',
      [userId]
    );

    res.json({ success: true, message: 'Profil pengguna berhasil diperbarui.', user: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/users/me/password
usersRouter.put('/me/password', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { old_password, new_password, new_password_confirmation } = req.body;

    if (!old_password || !new_password) {
      res.status(400).json({ success: false, message: 'Kata sandi saat ini dan kata sandi baru wajib diisi.' });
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
    const now = new Date().toISOString();
    await dbRun('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [newHash, now, userId]);

    res.json({ success: true, message: 'Kata sandi berhasil diperbarui.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
