import mongoose from 'mongoose';
import { GiftCatalog, GiftTransaction } from './gift.model';
import { User } from '../auth/user.model';
import { config } from '../../config';
import createHttpError from 'http-errors';

export const giftService = {
  async getCatalog() {
    return GiftCatalog.find({ isActive: true }).sort({ coinCost: 1 });
  },

  async sendGift(senderId: string, data: { giftId: string; streamId: string; receiverId: string; quantity?: number }) {
    const { giftId, streamId, receiverId, quantity = 1 } = data;

    const [sender, gift, receiver] = await Promise.all([
      User.findById(senderId),
      GiftCatalog.findById(giftId),
      User.findById(receiverId),
    ]);

    if (!gift || !gift.isActive) throw createHttpError(404, 'Gift not found or unavailable');
    if (!receiver) throw createHttpError(404, 'Receiver not found');

    const totalCoins = gift.coinCost * quantity;
    if (!sender || sender.walletBalance < totalCoins) {
      throw createHttpError(402, 'Insufficient coins', { code: 'INSUFFICIENT_COINS' });
    }

    const streamerCut = config.coins.streamerCutPercent / 100;
    const streamerEarnings = Math.floor(totalCoins * streamerCut);
    const platformFee = totalCoins - streamerEarnings;

    // Atomic wallet operations
    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      await User.findByIdAndUpdate(senderId, { $inc: { walletBalance: -totalCoins } }, { session });
      await User.findByIdAndUpdate(
        receiverId,
        { $inc: { walletBalance: streamerEarnings, totalEarnings: streamerEarnings } },
        { session },
      );

      const tx = await GiftTransaction.create([{
        senderId, receiverId,
        streamId, giftId,
        giftName: gift.name,
        quantity, totalCoins, streamerEarnings, platformFee,
      }], { session });

      await session.commitTransaction();
      return { transaction: tx[0], gift, totalCoins };
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  },

  async getLeaderboard(streamId: string) {
    return GiftTransaction.aggregate([
      { $match: { streamId: new mongoose.Types.ObjectId(streamId) } },
      { $group: { _id: '$senderId', totalCoins: { $sum: '$totalCoins' }, giftCount: { $sum: 1 } } },
      { $sort: { totalCoins: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { userId: '$_id', username: '$user.username', avatar: '$user.avatar', totalCoins: 1, giftCount: 1 } },
    ]);
  },

  async seedDefaultGifts() {
    const count = await GiftCatalog.countDocuments();
    if (count > 0) return;
    await GiftCatalog.insertMany([
      { name: 'Rose', emoji: '🌹', coinCost: 10, category: 'basic' },
      { name: 'Heart', emoji: '❤️', coinCost: 20, category: 'basic' },
      { name: 'Star', emoji: '⭐', coinCost: 50, category: 'basic' },
      { name: 'Diamond', emoji: '💎', coinCost: 100, category: 'premium' },
      { name: 'Crown', emoji: '👑', coinCost: 200, category: 'premium' },
      { name: 'Rocket', emoji: '🚀', coinCost: 500, category: 'special' },
      { name: 'Rainbow', emoji: '🌈', coinCost: 1000, category: 'special' },
    ]);
  },
};
