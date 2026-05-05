import Redis from 'ioredis';
import { config } from '../config';
import { logger } from '../utils/logger';

class RedisService {
  public client: Redis;

  constructor() {
    this.client = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      lazyConnect: false,
      retryStrategy: (times) => Math.min(times * 100, 3000),
    });

    this.client.on('connect', () => logger.info('✅ Redis connected'));
    this.client.on('error', (err) => logger.error('Redis error:', err));
  }

  // ─── Viewer Count ──────────────────────────────────────────────────────────
  async incrementViewers(streamId: string): Promise<number> {
    return this.client.incr(`stream:viewers:${streamId}`);
  }

  async decrementViewers(streamId: string): Promise<number> {
    const count = await this.client.decr(`stream:viewers:${streamId}`);
    if (count <= 0) await this.client.del(`stream:viewers:${streamId}`);
    return Math.max(0, count);
  }

  async getViewerCount(streamId: string): Promise<number> {
    const val = await this.client.get(`stream:viewers:${streamId}`);
    return val ? parseInt(val) : 0;
  }

  // ─── Active Streams ────────────────────────────────────────────────────────
  async setStreamLive(streamId: string, data: object): Promise<void> {
    await this.client.set(
      `stream:live:${streamId}`,
      JSON.stringify(data),
      'EX',
      60 * 60 * 6, // 6 hours max
    );
    await this.client.sadd('stream:live:all', streamId);
  }

  async removeStreamLive(streamId: string): Promise<void> {
    await this.client.del(`stream:live:${streamId}`);
    await this.client.srem('stream:live:all', streamId);
  }

  async getLiveStreams(): Promise<string[]> {
    return this.client.smembers('stream:live:all');
  }

  // ─── Session / Refresh Token Blocklist ─────────────────────────────────────
  async blacklistToken(token: string, ttlSeconds: number): Promise<void> {
    await this.client.set(`blacklist:${token}`, '1', 'EX', ttlSeconds);
  }

  async isTokenBlacklisted(token: string): Promise<boolean> {
    const val = await this.client.get(`blacklist:${token}`);
    return val === '1';
  }

  // ─── Room (Socket) Users ───────────────────────────────────────────────────
  async addSocketToRoom(room: string, socketId: string): Promise<void> {
    await this.client.sadd(`room:${room}:sockets`, socketId);
  }

  async removeSocketFromRoom(room: string, socketId: string): Promise<void> {
    await this.client.srem(`room:${room}:sockets`, socketId);
  }

  async getRoomSocketCount(room: string): Promise<number> {
    return this.client.scard(`room:${room}:sockets`);
  }

  // ─── Rate Limiting (in-app) ────────────────────────────────────────────────
  async checkRateLimit(key: string, limit: number, windowSecs: number): Promise<boolean> {
    const current = await this.client.incr(key);
    if (current === 1) await this.client.expire(key, windowSecs);
    return current <= limit;
  }

  // ─── Cache ────────────────────────────────────────────────────────────────
  async cache(key: string, value: any, ttl = 300): Promise<void> {
    await this.client.set(key, JSON.stringify(value), 'EX', ttl);
  }

  async getCached<T>(key: string): Promise<T | null> {
    const val = await this.client.get(key);
    return val ? JSON.parse(val) : null;
  }

  async invalidate(key: string): Promise<void> {
    await this.client.del(key);
  }

  // ─── Pub/Sub ──────────────────────────────────────────────────────────────
  async publish(channel: string, message: object): Promise<void> {
    await this.client.publish(channel, JSON.stringify(message));
  }
}

export const redisService = new RedisService();
