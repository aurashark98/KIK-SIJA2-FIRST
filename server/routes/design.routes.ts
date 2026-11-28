import { Router, type Request, type Response } from 'express';
import { dbGet, dbQuery, dbRun } from '../db/database.js';
import { authMiddleware } from '../middleware/auth.js';

export const designRouter = Router();

// GET /api/design/templates
designRouter.get('/templates', async (_req: Request, res: Response): Promise<void> => {
  try {
    const templates = await dbQuery('SELECT * FROM design_templates ORDER BY is_premium ASC, name ASC');
    const parsed = templates.map((t) => ({
      ...t,
      config: JSON.parse(t.config_json || '{}'),
    }));
    res.json({ success: true, templates: parsed });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/design/projects
designRouter.post('/projects', authMiddleware, async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { template_id, canvas_data, export_url, project_name } = req.body;

    const projId = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();

    // Create main project record
    await dbRun(
      `INSERT INTO projects (id, user_id, name, type, thumbnail_url, data, status, created_at, updated_at)
       VALUES (?, ?, ?, 'Desain Promosi', ?, ?, 'COMPLETED', ?, ?)`,
      [
        projId,
        userId,
        project_name || 'Desain Promosi Baru',
        export_url || '/images/rona-studio.png',
        JSON.stringify(canvas_data || {}),
        now,
        now,
      ]
    );

    // Create design project detail
    await dbRun(
      `INSERT INTO design_projects (id, user_id, project_id, template_id, canvas_data, export_url, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `dp_${Date.now()}`,
        userId,
        projId,
        template_id || null,
        JSON.stringify(canvas_data || {}),
        export_url || null,
        now,
        now,
      ]
    );

    res.status(201).json({ success: true, message: 'Desain berhasil disimpan ke proyek.', projectId: projId });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
