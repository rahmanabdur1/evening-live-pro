import { Request } from 'express';
import { Document } from 'mongoose';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'user' | 'streamer' | 'admin';
    username: string;
  };
}

export type UserRole = 'user' | 'streamer' | 'admin';

export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
}

export interface GiftPayload {
  giftId: string;
  streamId: string;
  receiverId: string;
  quantity: number;
}

export interface ChatMessage {
  id: string;
  streamId: string;
  userId: string;
  username: string;
  avatar?: string;
  message: string;
  type: 'text' | 'gift' | 'reaction' | 'join' | 'leave';
  giftData?: { giftId: string; giftName: string; coins: number; quantity: number };
  createdAt: Date;
}
