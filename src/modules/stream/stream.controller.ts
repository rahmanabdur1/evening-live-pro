import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../types';
import { streamService } from './stream.service';
import { sendSuccess, sendPaginated } from '../../utils/response';

export const streamController = {
  start: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const stream = await streamService.startStream(req.user!.id, req.body);
      return sendSuccess(res, { stream }, 201, 'Stream started');
    } catch (err) { next(err); }
  },

  stop: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const stream = await streamService.stopStream(req.user!.id);
      return sendSuccess(res, { stream }, 200, 'Stream ended');
    } catch (err) { next(err); }
  },

  list: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const category = req.query.category as string;
      const result = await streamService.getLiveStreams(page, limit, category);
      return sendPaginated(res, result.streams, result.total, result.page, result.limit);
    } catch (err) { next(err); }
  },

  get: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const stream = await streamService.getStream(req.params.id);
      return sendSuccess(res, { stream });
    } catch (err) { next(err); }
  },

  history: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const result = await streamService.getStreamHistory(req.user!.id, page, limit);
      return sendPaginated(res, result.streams, result.total, result.page, result.limit);
    } catch (err) { next(err); }
  },

  like: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const stream = await streamService.likeStream(req.params.id);
      return sendSuccess(res, { likeCount: stream?.likeCount });
    } catch (err) { next(err); }
  },

  // Nginx RTMP callbacks (no auth — called by Nginx internally)
  onPublish: async (req: any, res: Response, next: NextFunction) => {
    try {
      const { name: streamKey } = req.body; // Nginx sends form data
      await streamService.handleRtmpPublish(streamKey);
      res.status(200).send(); // Allow publish
    } catch {
      res.status(403).send(); // Deny publish
    }
  },

  onPublishDone: async (req: any, res: Response, next: NextFunction) => {
    try {
      const { name: streamKey } = req.body;
      await streamService.handleRtmpDone(streamKey);
      res.status(200).send();
    } catch (err) { next(err); }
  },
};
