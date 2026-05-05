import { WalletTransaction } from './wallet.model';
import { User } from '../auth/user.model';
import { config } from '../../config';
import createHttpError from 'http-errors';

export const walletService = {
  async getWallet(userId: string) {
    const user = await User.findById(userId).select('walletBalance totalEarnings');
    if (!user) throw createHttpError(404, 'User not found');
    return { walletBalance: user.walletBalance, totalEarnings: user.totalEarnings };
  },

  async getTransactions(userId: string, page = 1, limit = 20) {
    const [txns, total] = await Promise.all([
      WalletTransaction.find({ userId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      WalletTransaction.countDocuments({ userId }),
    ]);
    return { transactions: txns, total, page, limit };
  },

  /**
   * Add coins directly (for testing / promo codes).
   * In production this is triggered by Stripe webhook.
   */
  async addCoins(userId: string, coins: number, description = 'Coin purchase') {
    if (coins <= 0) throw createHttpError(400, 'Invalid coin amount');
    await User.findByIdAndUpdate(userId, { $inc: { walletBalance: coins } });
    await WalletTransaction.create({
      userId,
      type: 'deposit',
      amount: coins,
      usdAmount: coins * config.coins.usdPerCoin,
      description,
      status: 'completed',
    });
    const user = await User.findById(userId).select('walletBalance');
    return { walletBalance: user!.walletBalance };
  },

  /**
   * Coin packages available for purchase.
   */
  getCoinPackages() {
    return [
      { id: 'pack_100',   coins: 100,   usd: 0.99,  label: '100 Coins' },
      { id: 'pack_500',   coins: 500,   usd: 4.49,  label: '500 Coins' },
      { id: 'pack_1000',  coins: 1000,  usd: 7.99,  label: '1,000 Coins' },
      { id: 'pack_5000',  coins: 5000,  usd: 34.99, label: '5,000 Coins' },
      { id: 'pack_10000', coins: 10000, usd: 59.99, label: '10,000 Coins' },
    ];
  },
};
