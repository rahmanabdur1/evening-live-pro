import { User, IUser } from './user.model';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../../utils/token';
import { redisService } from '../../services/redis.service';
import { generateStreamKey } from '../../utils/streamKey';
import createHttpError from 'http-errors';

export const authService = {
  async register(data: { username: string; email: string; password: string }) {
    const existing = await User.findOne({ $or: [{ email: data.email }, { username: data.username }] });
    if (existing) throw createHttpError(409, 'Username or email already taken', { code: 'DUPLICATE_USER' });

    const user = await User.create(data);
    return this._issueTokens(user);
  },

  async login(email: string, password: string) {
    const user = await User.findOne({ email }).select('+password');
    if (!user) throw createHttpError(401, 'Invalid credentials', { code: 'INVALID_CREDENTIALS' });
    if (user.isBanned) throw createHttpError(403, `Account banned: ${user.banReason}`, { code: 'ACCOUNT_BANNED' });

    const valid = await user.comparePassword(password);
    if (!valid) throw createHttpError(401, 'Invalid credentials', { code: 'INVALID_CREDENTIALS' });

    return this._issueTokens(user);
  },

  async refreshTokens(refreshToken: string) {
    let payload: any;
    try {
      payload = verifyRefreshToken(refreshToken);
    } catch {
      throw createHttpError(401, 'Invalid refresh token', { code: 'INVALID_REFRESH_TOKEN' });
    }

    const user = await User.findById(payload.id).select('+refreshToken');
    if (!user || user.refreshToken !== refreshToken) {
      throw createHttpError(401, 'Refresh token mismatch', { code: 'INVALID_REFRESH_TOKEN' });
    }

    return this._issueTokens(user);
  },

  async logout(userId: string, accessToken: string) {
    await User.findByIdAndUpdate(userId, { refreshToken: null });
    await redisService.blacklistToken(accessToken, 60 * 60 * 24 * 7);
  },

  async getMe(userId: string) {
    const user = await User.findById(userId);
    if (!user) throw createHttpError(404, 'User not found', { code: 'USER_NOT_FOUND' });
    return user;
  },

  async upgradeToStreamer(userId: string) {
    const key = generateStreamKey(userId);
    const user = await User.findByIdAndUpdate(
      userId,
      { role: 'streamer', streamKey: key },
      { new: true },
    );
    return user;
  },

  async updateProfile(userId: string, data: { bio?: string; avatar?: string; username?: string }) {
    if (data.username) {
      const exists = await User.findOne({ username: data.username, _id: { $ne: userId } });
      if (exists) throw createHttpError(409, 'Username taken', { code: 'USERNAME_TAKEN' });
    }
    return User.findByIdAndUpdate(userId, data, { new: true, runValidators: true });
  },

  async _issueTokens(user: IUser) {
    const payload = { id: user._id.toString(), role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);
    await User.findByIdAndUpdate(user._id, { refreshToken });
    return { accessToken, refreshToken, user };
  },
};
