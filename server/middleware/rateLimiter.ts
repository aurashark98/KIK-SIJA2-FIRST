import type { NextFunction, Request, Response } from 'express';

interface RateLimitRecord {
  timestamps: number[];
}

const store = new Map<string, RateLimitRecord>();

// Clean up stale entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, record] of store.entries()) {
    record.timestamps = record.timestamps.filter((t) => now - t < 300000);
    if (record.timestamps.length === 0) {
      store.delete(key);
    }
  }
}, 300000);

export interface RateLimitOptions {
  windowMs?: number; // Time window in milliseconds (default: 1 minute)
  max?: number; // Max requests allowed per window (default: 30)
  message?: string;
}

export function rateLimiter(options: RateLimitOptions = {}) {
  const windowMs = options.windowMs || 60 * 1000; // 1 minute
  const max = options.max || 30;
  const message = options.message || 'Terlalu banyak permintaan. Silakan coba beberapa saat lagi.';

  return (req: Request, res: Response, next: NextFunction): void => {
    // In test environment or health checks, bypass rate limiting
    if (process.env.NODE_ENV === 'test' || req.path.startsWith('/api/health')) {
      next();
      return;
    }

    const ip = req.ip || req.socket.remoteAddress || '127.0.0.1';
    const key = `${ip}:${req.baseUrl || req.path}`;
    const now = Date.now();

    let record = store.get(key);
    if (!record) {
      record = { timestamps: [] };
      store.set(key, record);
    }

    // Filter out timestamps outside window
    record.timestamps = record.timestamps.filter((t) => now - t < windowMs);

    if (record.timestamps.length >= max) {
      res.status(429).json({
        success: false,
        message,
        retryAfterMs: Math.max(0, windowMs - (now - record.timestamps[0])),
      });
      return;
    }

    record.timestamps.push(now);
    next();
  };
}
