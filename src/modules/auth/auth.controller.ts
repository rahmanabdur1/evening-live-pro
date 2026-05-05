import { Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { authService } from './auth.service';
import { validate } from '../../middleware/validate.middleware';
import { authenticate } from '../../middleware/auth.middleware';
import { sendSuccess, sendError } from '../../utils/response';
import { AuthRequest } from '../../types';

export const registerValidation = [
  body('username').trim().isLength({ min: 3, max: 30 }).withMessage('Username must be 3-30 characters'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validate,
];

export const loginValidation = [
  body('email').isEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

export const authController = {
  register: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { accessToken, refreshToken, user } = await authService.register(req.body);
      return sendSuccess(res, { accessToken, refreshToken, user }, 201, 'Registration successful');
    } catch (err) { next(err); }
  },

  login: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { email, password } = req.body;
      const { accessToken, refreshToken, user } = await authService.login(email, password);
      return sendSuccess(res, { accessToken, refreshToken, user }, 200, 'Login successful');
    } catch (err) { next(err); }
  },

  refresh: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) return sendError(res, 'Refresh token required', 400, 'BAD_REQUEST');
      const tokens = await authService.refreshTokens(refreshToken);
      return sendSuccess(res, tokens);
    } catch (err) { next(err); }
  },

  logout: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const token = req.headers.authorization!.slice(7);
      await authService.logout(req.user!.id, token);
      return sendSuccess(res, null, 200, 'Logged out successfully');
    } catch (err) { next(err); }
  },

  getMe: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await authService.getMe(req.user!.id);
      return sendSuccess(res, { user });
    } catch (err) { next(err); }
  },

  upgradeToStreamer: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await authService.upgradeToStreamer(req.user!.id);
      return sendSuccess(res, { user, streamKey: user?.streamKey }, 200, 'Upgraded to streamer');
    } catch (err) { next(err); }
  },

  updateProfile: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const user = await authService.updateProfile(req.user!.id, req.body);
      return sendSuccess(res, { user }, 200, 'Profile updated');
    } catch (err) { next(err); }
  },
};
