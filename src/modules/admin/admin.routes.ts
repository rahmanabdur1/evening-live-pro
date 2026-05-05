import { Router, Response, NextFunction } from 'express';
import { adminService } from './admin.service';
import { walletService } from '../wallet/wallet.service';
import { authenticate, authorize } from '../../middleware/auth.middleware';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { AuthRequest } from '../../types';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get('/dashboard', async (_req, res: Response, next: NextFunction) => {
  try {
    return sendSuccess(res, await adminService.getDashboard());
  } catch (err) { next(err); }
});

router.get('/users', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const { search, role } = req.query as any;
    const result = await adminService.getUsers(page, limit, search, role);
    return sendPaginated(res, result.users, result.total, result.page, result.limit);
  } catch (err) { next(err); }
});

router.post('/users/:id/ban', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await adminService.banUser(req.params.id, req.body.reason || 'Violation of terms');
    return sendSuccess(res, { user });
  } catch (err) { next(err); }
});

router.post('/users/:id/unban', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = await adminService.unbanUser(req.params.id);
    return sendSuccess(res, { user });
  } catch (err) { next(err); }
});

router.post('/users/:id/add-coins', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await walletService.addCoins(req.params.id, req.body.coins, 'Admin grant');
    return sendSuccess(res, result);
  } catch (err) { next(err); }
});

router.get('/streams', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await adminService.getStreams(page, limit, req.query.status as string);
    return sendPaginated(res, result.streams, result.total, result.page, result.limit);
  } catch (err) { next(err); }
});

router.post('/streams/:id/force-end', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const stream = await adminService.forceEndStream(req.params.id);
    return sendSuccess(res, { stream });
  } catch (err) { next(err); }
});

export default router;
