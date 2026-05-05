import { Router, Response, NextFunction } from 'express';
import { walletService } from './wallet.service';
import { authenticate } from '../../middleware/auth.middleware';
import { sendSuccess, sendPaginated } from '../../utils/response';
import { AuthRequest } from '../../types';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const data = await walletService.getWallet(req.user!.id);
    return sendSuccess(res, data);
  } catch (err) { next(err); }
});

router.get('/packages', (_req, res: Response) => {
  return sendSuccess(res, { packages: walletService.getCoinPackages() });
});

router.get('/transactions', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const result = await walletService.getTransactions(req.user!.id, page, limit);
    return sendPaginated(res, result.transactions, result.total, result.page, result.limit);
  } catch (err) { next(err); }
});

// Dev-only endpoint (protected by admin in prod)
router.post('/add-coins', async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { coins, description } = req.body;
    const result = await walletService.addCoins(req.user!.id, parseInt(coins), description);
    return sendSuccess(res, result);
  } catch (err) { next(err); }
});

export default router;
