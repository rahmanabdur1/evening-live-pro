import { User } from '../auth/user.model';
import { Stream } from '../stream/stream.model';
import { GiftTransaction } from '../gift/gift.model';
import { redisService } from '../../services/redis.service';
import createHttpError from 'http-errors';

export const adminService = {
  async getDashboard() {
    const [totalUsers, totalStreamers, activeStreams, totalStreams, recentGifts] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'streamer' }),
      Stream.countDocuments({ status: 'live' }),
      Stream.countDocuments(),
      GiftTransaction.aggregate([
        { $group: { _id: null, total: { $sum: '$totalCoins' }, count: { $sum: 1 } } },
      ]),
    ]);

    const liveStreamIds = await redisService.getLiveStreams();

    return {
      totalUsers,
      totalStreamers,
      activeStreams,
      totalStreams,
      liveStreamCount: liveStreamIds.length,
      totalGiftCoins: recentGifts[0]?.total || 0,
      totalGiftTransactions: recentGifts[0]?.count || 0,
    };
  },

  async getUsers(page = 1, limit = 20, search?: string, role?: string) {
    const filter: any = {};
    if (search) filter.$text = { $search: search };
    if (role) filter.role = role;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ]);
    return { users, total, page, limit };
  },

  async banUser(userId: string, reason: string) {
    const user = await User.findById(userId);
    if (!user) throw createHttpError(404, 'User not found');
    if (user.role === 'admin') throw createHttpError(403, 'Cannot ban admin');
    return User.findByIdAndUpdate(userId, { isBanned: true, banReason: reason }, { new: true });
  },

  async unbanUser(userId: string) {
    return User.findByIdAndUpdate(userId, { isBanned: false, banReason: undefined }, { new: true });
  },

  async forceEndStream(streamId: string) {
    const stream = await Stream.findByIdAndUpdate(streamId, { status: 'ended', endedAt: new Date() }, { new: true });
    if (stream) await redisService.removeStreamLive(streamId);
    return stream;
  },

  async getStreams(page = 1, limit = 20, status?: string) {
    const filter: any = {};
    if (status) filter.status = status;
    const [streams, total] = await Promise.all([
      Stream.find(filter)
        .populate('userId', 'username avatar')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Stream.countDocuments(filter),
    ]);
    return { streams, total, page, limit };
  },
};
