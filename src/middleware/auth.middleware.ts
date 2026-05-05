import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/token';
import { redisService } from '../services/redis.service';
import { sendError } from '../utils/response';
import { AuthRequest } from '../types';

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return sendError(res, 'No token provided', 401, 'UNAUTHORIZED');
  }

  const token = authHeader.slice(7);

  const blacklisted = await redisService.isTokenBlacklisted(token);
  if (blacklisted) {
    return sendError(res, 'Token has been revoked', 401, 'TOKEN_REVOKED');
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.id, role: payload.role as any, username: '' };
    next();
  } catch {
    return sendError(res, 'Invalid or expired token', 401, 'UNAUTHORIZED');
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return sendError(res, 'Insufficient permissions', 403, 'FORBIDDEN');
    }
    next();
  };
};

export const optionalAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) return next();

  try {
    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    req.user = { id: payload.id, role: payload.role as any, username: '' };
  } catch {}
  next();
};
