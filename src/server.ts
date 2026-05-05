import http from 'http';
import { Server as SocketServer } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import app from './app';
import { config } from './config';
import { connectDatabase } from './services/database.service';
import { logger } from './utils/logger';
import { registerChatGateway } from './sockets/chat.gateway';
import { giftService } from './modules/gift/gift.service';

const httpServer = http.createServer(app);

// ─── Socket.IO Setup ────────────────────────────────────────────────────────
const io = new SocketServer(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  transports: ['websocket', 'polling'],
  pingTimeout: 20000,
  pingInterval: 10000,
});

// ─── Redis Adapter (multi-instance WebSocket scaling) ──────────────────────
const pubClient = new Redis({
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
});
const subClient = pubClient.duplicate();

io.adapter(createAdapter(pubClient, subClient));
logger.info('✅ Socket.IO Redis adapter connected');

// ─── Register Chat Gateway ──────────────────────────────────────────────────
registerChatGateway(io);

// ─── Graceful Shutdown ──────────────────────────────────────────────────────
const shutdown = async (signal: string) => {
  logger.info(`Received ${signal} — shutting down gracefully...`);
  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
  process.exit(1);
});

// ─── Bootstrap ──────────────────────────────────────────────────────────────
const bootstrap = async () => {
  await connectDatabase();
  await giftService.seedDefaultGifts(); // Seed gift catalog on startup

  httpServer.listen(config.port, () => {
    logger.info(`🚀 Evening Live Pro running on port ${config.port}`);
    logger.info(`📚 Swagger docs: http://localhost:${config.port}/api/docs`);
    logger.info(`🔌 WebSocket: ws://localhost:${config.port}`);
    logger.info(`🌍 Environment: ${config.env}`);
  });
};

bootstrap();

export { io };
