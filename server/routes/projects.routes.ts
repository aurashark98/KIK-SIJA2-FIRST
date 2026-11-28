import { Router, type Request, type Response } from 'express';
import { dbGet, dbQuery, dbRun } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const projectsRouter = Router();

// GET /api/projects
projectsRouter.get('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { type } = req.query;

    let query = 'SELECT * FROM projects WHERE user_id = ?';
    const params: any[] = [userId];

    if (type && type !== 'Semua proyek') {
      query += ' AND type = ?';
      params.push(type);
    }

    query += ' ORDER BY created_at DESC';
    const projects = await dbQuery(query, params);
    res.json({ success: true, projects });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/projects
projectsRouter.post('/', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { name, type, thumbnail_url, data } = req.body;

    if (!name || !type) {
      res.status(400).json({ success: false, message: 'Nama dan jenis proyek wajib diisi.' });
      return;
    }

    const projId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO projects (id, user_id, name, type, thumbnail_url, data, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', ?, ?)`,
      [
        projId,
        userId,
        name.trim(),
        type,
        thumbnail_url || '/images/rona-studio.png',
        data ? JSON.stringify(data) : null,
        now,
        now,
      ]
    );

    const created = await dbGet('SELECT * FROM projects WHERE id = ?', [projId]);
    res.status(201).json({ success: true, message: 'Proyek berhasil disimpan.', project: created });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/projects/:id
projectsRouter.delete('/:id', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const existing = await dbGet('SELECT id FROM projects WHERE id = ? AND user_id = ?', [id, userId]);
    if (!existing) {
      res.status(404).json({ success: false, message: 'Proyek tidak ditemukan.' });
      return;
    }

    await dbRun('DELETE FROM projects WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ success: true, message: 'Proyek berhasil dihapus.' });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
