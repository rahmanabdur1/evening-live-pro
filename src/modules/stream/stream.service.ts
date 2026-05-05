import { Stream } from './stream.model';
import { User } from '../auth/user.model';
import { redisService } from '../../services/redis.service';
import { buildRtmpUrl, buildHlsUrl } from '../../utils/streamKey';
import { config } from '../../config';
import createHttpError from 'http-errors';
import mongoose from 'mongoose';

export const streamService = {
  async startStream(userId: string, data: { title: string; description?: string; category?: string; tags?: string[] }) {
    const user = await User.findById(userId);
    if (!user) throw createHttpError(404, 'User not found');
    if (user.role !== 'streamer' && user.role !== 'admin') {
      throw createHttpError(403, 'Only streamers can start a stream. Upgrade your account first.', { code: 'NOT_STREAMER' });
    }

    const activeStream = await Stream.findOne({ userId, status: 'live' });
    if (activeStream) throw createHttpError(409, 'You already have an active stream', { code: 'STREAM_ACTIVE' });

    const streamKey = user.streamKey!;
    const rtmpUrl = buildRtmpUrl(config.stream.rtmpServer, streamKey);
    const hlsUrl = buildHlsUrl(config.stream.hlsBaseUrl, streamKey);

    const stream = await Stream.create({
      userId,
      title: data.title,
      description: data.description,
      category: data.category || 'general',
      tags: data.tags || [],
      streamKey,
      rtmpUrl,
      hlsUrl,
      status: 'live',
      startedAt: new Date(),
    });

    await redisService.setStreamLive(stream._id.toString(), {
      streamId: stream._id,
      userId,
      title: stream.title,
      hlsUrl: stream.hlsUrl,
    });

    return stream;
  },

  async stopStream(userId: string) {
    const stream = await Stream.findOne({ userId, status: 'live' });
    if (!stream) throw createHttpError(404, 'No active stream found', { code: 'NO_ACTIVE_STREAM' });

    const startTime = stream.startedAt ? stream.startedAt.getTime() : Date.now();
    const durationSeconds = Math.floor((Date.now() - startTime) / 1000);
    const finalViewerCount = await redisService.getViewerCount(stream._id.toString());

    await Stream.findByIdAndUpdate(stream._id, {
      status: 'ended',
      endedAt: new Date(),
      duration: durationSeconds,
      viewerCount: 0,
    });

    await redisService.removeStreamLive(stream._id.toString());
    return stream;
  },

  async getLiveStreams(page = 1, limit = 20, category?: string) {
    const filter: any = { status: 'live' };
    if (category) filter.category = category;

    const [streams, total] = await Promise.all([
      Stream.find(filter)
        .populate('userId', 'username avatar followerCount')
        .sort({ viewerCount: -1, startedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Stream.countDocuments(filter),
    ]);

    // Attach live viewer count from Redis
    const enriched = await Promise.all(
      streams.map(async (s) => ({
        ...s,
        viewerCount: await redisService.getViewerCount(s._id.toString()),
      })),
    );

    return { streams: enriched, total, page, limit };
  },

  async getStream(streamId: string) {
    const stream = await Stream.findById(streamId).populate('userId', 'username avatar bio followerCount');
    if (!stream) throw createHttpError(404, 'Stream not found', { code: 'STREAM_NOT_FOUND' });

    const liveViewerCount = stream.status === 'live'
      ? await redisService.getViewerCount(streamId)
      : stream.viewerCount;

    return { ...stream.toJSON(), viewerCount: liveViewerCount };
  },

  async getStreamHistory(userId: string, page = 1, limit = 20) {
    const [streams, total] = await Promise.all([
      Stream.find({ userId, status: 'ended' }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      Stream.countDocuments({ userId, status: 'ended' }),
    ]);
    return { streams, total, page, limit };
  },

  async likeStream(streamId: string) {
    const stream = await Stream.findByIdAndUpdate(streamId, { $inc: { likeCount: 1 } }, { new: true });
    return stream;
  },

  async updateViewerCount(streamId: string, delta: 1 | -1): Promise<number> {
    let count: number;
    if (delta === 1) {
      count = await redisService.incrementViewers(streamId);
      await Stream.findByIdAndUpdate(streamId, { $inc: { totalViews: 1 }, $max: { peakViewerCount: count } });
    } else {
      count = await redisService.decrementViewers(streamId);
    }
    await Stream.findByIdAndUpdate(streamId, { viewerCount: count });
    return count;
  },

  // Called by Nginx RTMP on_publish callback
  async handleRtmpPublish(streamKey: string) {
    const user = await User.findOne({ streamKey });
    if (!user) throw createHttpError(403, 'Invalid stream key');
    return user;
  },

  // Called by Nginx RTMP on_publish_done callback
  async handleRtmpDone(streamKey: string) {
    const user = await User.findOne({ streamKey });
    if (!user) return;
    const stream = await Stream.findOne({ userId: user._id, status: 'live' });
    if (stream) {
      await streamService.stopStream(user._id.toString());
    }
  },
};
