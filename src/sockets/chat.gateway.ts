import { Server, Socket } from 'socket.io';
import { verifyAccessToken } from '../utils/token';
import { redisService } from '../services/redis.service';
import { streamService } from '../modules/stream/stream.service';
import { giftService } from '../modules/gift/gift.service';
import { logger } from '../utils/logger';
import { v4 as uuidv4 } from 'uuid';

interface AuthSocket extends Socket {
  userId?: string;
  username?: string;
  role?: string;
  currentRoom?: string;
}

export const registerChatGateway = (io: Server) => {
  // ─── Auth middleware for WebSocket ─────────────────────────────────────────
  io.use(async (socket: AuthSocket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token as string;

    if (!token) {
      // Allow guest connections for viewing
      socket.userId = `guest_${socket.id}`;
      socket.username = 'Guest';
      socket.role = 'guest';
      return next();
    }

    try {
      const payload = verifyAccessToken(token);
      const blacklisted = await redisService.isTokenBlacklisted(token);
      if (blacklisted) return next(new Error('Token revoked'));

      socket.userId = payload.id;
      socket.role = payload.role;
      // username will be populated from User model if needed
      socket.username = `user_${payload.id.slice(-4)}`;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket: AuthSocket) => {
    logger.debug(`Socket connected: ${socket.id} (user: ${socket.userId})`);

    // ─── Join Stream Room ─────────────────────────────────────────────────────
    socket.on('join_room', async ({ streamId }: { streamId: string }) => {
      if (socket.currentRoom) {
        socket.leave(socket.currentRoom);
        if (socket.userId) {
          await redisService.removeSocketFromRoom(socket.currentRoom, socket.id);
        }
        await streamService.updateViewerCount(socket.currentRoom, -1);
        socket.to(socket.currentRoom).emit('user_left', { userId: socket.userId, username: socket.username });
      }

      socket.currentRoom = streamId;
      await socket.join(streamId);
      await redisService.addSocketToRoom(streamId, socket.id);

      const viewerCount = await streamService.updateViewerCount(streamId, 1);
      const roomSize = await redisService.getRoomSocketCount(streamId);

      socket.emit('joined_room', { streamId, viewerCount, roomSize });
      socket.to(streamId).emit('user_joined', {
        userId: socket.userId,
        username: socket.username,
        viewerCount,
      });

      // System message in chat
      io.to(streamId).emit('chat_message', {
        id: uuidv4(),
        type: 'join',
        userId: socket.userId,
        username: socket.username,
        message: `${socket.username} joined`,
        createdAt: new Date(),
      });
    });

    // ─── Leave Stream Room ────────────────────────────────────────────────────
    socket.on('leave_room', async () => {
      await handleLeave(socket, io);
    });

    // ─── Send Chat Message ────────────────────────────────────────────────────
    socket.on('send_message', async (data: { message: string }) => {
      if (!socket.currentRoom) return;
      if (!data.message || data.message.trim().length === 0) return;
      if (data.message.length > 200) {
        return socket.emit('error', { message: 'Message too long (max 200 chars)' });
      }

      const msg = {
        id: uuidv4(),
        type: 'text',
        streamId: socket.currentRoom,
        userId: socket.userId,
        username: socket.username,
        message: data.message.trim(),
        createdAt: new Date(),
      };

      io.to(socket.currentRoom).emit('chat_message', msg);
    });

    // ─── Send Reaction ────────────────────────────────────────────────────────
    socket.on('reaction', async ({ emoji }: { emoji: string }) => {
      if (!socket.currentRoom) return;
      io.to(socket.currentRoom).emit('reaction', {
        userId: socket.userId,
        username: socket.username,
        emoji,
      });
    });

    // ─── Send Gift (via WebSocket — real deduction happens in REST) ───────────
    socket.on('gift_send', async (data: { giftId: string; receiverId: string; quantity?: number }) => {
      if (!socket.currentRoom || !socket.userId || socket.role === 'guest') {
        return socket.emit('error', { message: 'Must be logged in to send gifts' });
      }

      try {
        const result = await giftService.sendGift(socket.userId, {
          giftId: data.giftId,
          streamId: socket.currentRoom,
          receiverId: data.receiverId,
          quantity: data.quantity || 1,
        });

        // Broadcast gift animation to everyone in room
        io.to(socket.currentRoom).emit('gift_received', {
          id: uuidv4(),
          type: 'gift',
          senderId: socket.userId,
          senderName: socket.username,
          receiverId: data.receiverId,
          gift: {
            id: result.gift._id,
            name: result.gift.name,
            emoji: result.gift.emoji,
            coins: result.gift.coinCost,
            quantity: data.quantity || 1,
          },
          totalCoins: result.totalCoins,
          createdAt: new Date(),
        });

        // Notify sender of new balance
        socket.emit('wallet_update', { coinsDeducted: result.totalCoins });
      } catch (err: any) {
        socket.emit('error', { message: err.message, code: err.code });
      }
    });

    // ─── Stream Live Status Update (streamer only) ────────────────────────────
    socket.on('stream_status', (data: { title?: string }) => {
      if (!socket.currentRoom) return;
      socket.to(socket.currentRoom).emit('stream_status', data);
    });

    // ─── Disconnect ───────────────────────────────────────────────────────────
    socket.on('disconnect', async () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
      await handleLeave(socket, io);
    });
  });

  async function handleLeave(socket: AuthSocket, io: Server) {
    if (!socket.currentRoom) return;
    const room = socket.currentRoom;
    socket.currentRoom = undefined;

    await redisService.removeSocketFromRoom(room, socket.id);
    const viewerCount = await streamService.updateViewerCount(room, -1);

    socket.to(room).emit('user_left', {
      userId: socket.userId,
      username: socket.username,
      viewerCount,
    });

    io.to(room).emit('chat_message', {
      id: uuidv4(),
      type: 'leave',
      userId: socket.userId,
      username: socket.username,
      message: `${socket.username} left`,
      createdAt: new Date(),
    });

    await socket.leave(room);
  }
};
