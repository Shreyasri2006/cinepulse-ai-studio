import { Request, Response, NextFunction } from 'express';
import { AuthService, PublicUser } from '../services/authService.js';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
  authToken?: string;
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieToken = (req as any).cookies?.cinepulse_session;
  if (cookieToken) return String(cookieToken);
  const queryToken = req.query.token;
  if (typeof queryToken === 'string' && queryToken.trim()) {
    return queryToken.trim();
  }
  return null;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      return res.status(401).json({
        code: 'AUTH_REQUIRED',
        error: 'Authentication required. Please sign in to access your studio workspace.'
      });
    }

    const user = await AuthService.getUserByToken(token);
    if (!user) {
      return res.status(401).json({
        code: 'INVALID_SESSION',
        error: 'Your session has expired. Please sign in again.'
      });
    }

    req.user = user;
    req.authToken = token;
    next();
  } catch (err) {
    next(err);
  }
}

export function createRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.baseUrl || req.path}`;
    const now = Date.now();
    const record = hits.get(key);

    if (!record || record.resetAt < now) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please slow down and try again shortly.'
      });
    }

    record.count += 1;
    next();
  };
}
