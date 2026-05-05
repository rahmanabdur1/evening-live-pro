import dotenv from 'dotenv';
dotenv.config();

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '5000'),

  mongo: { uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/evening_live_pro' },

  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'change-me-in-production',
    expire: process.env.JWT_EXPIRE || '7d',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'refresh-change-me',
    refreshExpire: process.env.JWT_REFRESH_EXPIRE || '30d',
  },

  stream: {
    rtmpServer: process.env.RTMP_SERVER || 'rtmp://localhost:1935/live',
    hlsBaseUrl: process.env.HLS_BASE_URL || 'http://localhost:8080/hls',
  },

  stripe: {
    secretKey: process.env.STRIPE_SECRET_KEY || '',
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
  },

  cdn: {
    baseUrl: process.env.CDN_BASE_URL || 'http://localhost:8080',
    bucket: process.env.DO_SPACES_BUCKET || 'evening-live-pro',
  },

  admin: { secretKey: process.env.ADMIN_SECRET_KEY || 'admin-secret' },

  coins: { usdPerCoin: 0.01, streamerCutPercent: 70 },
};
