import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { dbGet } from '../db/database.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'umkm_creative_studio_jwt_secret_token_2026_xyz';

export interface AuthUser {
  id: string;
  email: string;
  full_name: string;
  role: 'USER' | 'ADMIN';
  account_status?: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      token?: string;
    }
  }
}

export function signToken(userId: string, expiresIn: string | number = '14d'): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn } as any);
}

export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Autentikasi diperlukan. Silakan login terlebih dahulu.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: string };
    const user = await dbGet<AuthUser>(
      'SELECT id, email, full_name, role, account_status FROM users WHERE id = ?',
      [payload.userId]
    );

    if (!user) {
      res.status(401).json({ success: false, message: 'Sesi tidak valid atau pengguna telah dihapus.' });
      return;
    }

    if (user.account_status && user.account_status !== 'ACTIVE') {
      res.status(403).json({
        success: false,
        message: `Akun Anda sedang ${user.account_status === 'SUSPENDED' ? 'dibekukan' : 'tidak aktif'}. Hubungi administrator.`,
      });
      return;
    }

    req.user = user;
    req.token = token;
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      res.status(401).json({ success: false, message: 'Sesi login telah kedaluwarsa. Silakan masuk kembali.' });
      return;
    }
    res.status(401).json({ success: false, message: 'Token otentikasi tidak valid.' });
  }
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user || req.user.role !== 'ADMIN') {
    res.status(403).json({ success: false, message: 'Akses ditolak. Endpoint ini hanya untuk Administrator.' });
    return;
  }
  next();
}
