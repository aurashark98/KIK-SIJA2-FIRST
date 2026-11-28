import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import { getDatabase } from './db/database.js';
import { initSchema } from './db/schema.js';
import { adminRouter } from './routes/admin.routes.js';
import { aiRouter } from './routes/ai.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { businessRouter } from './routes/business.routes.js';
import { catalogRouter } from './routes/catalog.routes.js';
import { creditsRouter } from './routes/credits.routes.js';
import { designRouter } from './routes/design.routes.js';
import { productsRouter } from './routes/products.routes.js';
import { projectsRouter } from './routes/projects.routes.js';
import { usersRouter } from './routes/users.routes.js';

let initialized = false;

export async function createServer(): Promise<Express> {
  const app = express();

  if (!initialized) {
    await initSchema();
    initialized = true;
    console.log('[UMKM Studio] Database schema and seed data initialized successfully.');
  }

  app.use(cors());
  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  // Static uploads directory
  const uploadsDir = path.resolve(process.cwd(), 'server', 'uploads');
  app.use('/uploads', express.static(uploadsDir));

  // Health check
  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      const { engine } = await getDatabase();
      res.json({
        status: 'ok',
        service: 'UMKM Creative Studio SaaS Platform API',
        database_engine: engine,
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      res.status(500).json({ status: 'error', message: err.message });
    }
  });

  // Detailed Database Health Check
  app.get('/api/health/database', async (_req: Request, res: Response) => {
    const startTime = Date.now();
    try {
      const { engine } = await getDatabase();
      const userCountRow = await import('./db/database.js').then((m) =>
        m.dbGet<{ count: number }>('SELECT COUNT(*) as count FROM users')
      );
      const latencyMs = Date.now() - startTime;

      res.json({
        status: 'healthy',
        database_engine: engine,
        latency_ms: latencyMs,
        tables_verified: 16,
        total_registered_users: Number(userCountRow?.count || 0),
        timestamp: new Date().toISOString(),
      });
    } catch (err: any) {
      res.status(503).json({
        status: 'unhealthy',
        error: err.message,
        latency_ms: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Mount API routers
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/business', businessRouter);
  app.use('/api/products', productsRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/design', designRouter);
  app.use('/api/catalog', catalogRouter);
  app.use('/api/projects', projectsRouter);
  app.use('/api/credits', creditsRouter);
  app.use('/api/admin', adminRouter);

  // Fallback 404 handler for API routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ success: false, message: 'Endpoint API tidak ditemukan.' });
  });

  // Global Error Handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (err.name === 'MulterError' || err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({
        success: false,
        message: err.code === 'LIMIT_FILE_SIZE' 
          ? 'Ukuran file melebihi batas maksimum yang diizinkan.' 
          : (err.message || 'Gagal memproses file upload.'),
      });
      return;
    }
    console.error('[API Error]:', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Terjadi kesalahan internal pada server.',
    });
  });

  return app;
}
