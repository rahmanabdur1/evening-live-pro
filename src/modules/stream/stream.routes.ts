import { Router } from 'express';
import { streamController } from './stream.controller';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth.middleware';

const router = Router();

// Public
router.get('/', optionalAuth, streamController.list);
router.get('/:id', optionalAuth, streamController.get);

// Authenticated
router.post('/start', authenticate, authorize('streamer', 'admin'), streamController.start);
router.post('/stop', authenticate, authorize('streamer', 'admin'), streamController.stop);
router.get('/me/history', authenticate, streamController.history);
router.post('/:id/like', authenticate, streamController.like);

// Nginx RTMP internal callbacks (no user auth)
router.post('/rtmp/on-publish', streamController.onPublish);
router.post('/rtmp/on-publish-done', streamController.onPublishDone);

export default router;
