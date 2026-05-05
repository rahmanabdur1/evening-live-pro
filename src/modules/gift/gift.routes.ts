import { Router, Response, NextFunction } from 'express';
import { giftService } from './gift.service';
import { authenticate } from '../../middleware/auth.middleware';
import { sendSuccess } from '../../utils/response';
import { AuthRequest } from '../../types';

const router = Router();

router.get('/catalog', async (_req, res: Response, next: NextFunction) => {
  try {
    const gifts = await giftService.getCatalog();
    return sendSuccess(res, { gifts });
  } catch (err) { next(err); }
});

router.post('/send', authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await giftService.sendGift(req.user!.id, req.body);
    return sendSuccess(res, result, 201, 'Gift sent!');
  } catch (err) { next(err); }
});

router.get('/leaderboard/:streamId', async (req, res: Response, next: NextFunction) => {
  try {
    const leaderboard = await giftService.getLeaderboard(req.params.streamId);
    return sendSuccess(res, { leaderboard });
  } catch (err) { next(err); }
});

export default router;
