import mongoose, { Schema, Document } from 'mongoose';

export interface IGiftCatalog extends Document {
  name: string;
  emoji: string;
  imageUrl?: string;
  coinCost: number;
  category: 'basic' | 'premium' | 'special';
  animationUrl?: string;
  isActive: boolean;
}

export interface IGiftTransaction extends Document {
  senderId: mongoose.Types.ObjectId;
  receiverId: mongoose.Types.ObjectId;
  streamId: mongoose.Types.ObjectId;
  giftId: mongoose.Types.ObjectId;
  giftName: string;
  quantity: number;
  totalCoins: number;
  streamerEarnings: number; // 70% of totalCoins
  platformFee: number;     // 30%
  createdAt: Date;
}

const GiftCatalogSchema = new Schema<IGiftCatalog>(
  {
    name: { type: String, required: true },
    emoji: { type: String, required: true },
    imageUrl: { type: String },
    coinCost: { type: Number, required: true, min: 1 },
    category: { type: String, enum: ['basic', 'premium', 'special'], default: 'basic' },
    animationUrl: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const GiftTransactionSchema = new Schema<IGiftTransaction>(
  {
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    receiverId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    streamId: { type: Schema.Types.ObjectId, ref: 'Stream', required: true, index: true },
    giftId: { type: Schema.Types.ObjectId, ref: 'GiftCatalog', required: true },
    giftName: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    totalCoins: { type: Number, required: true },
    streamerEarnings: { type: Number, required: true },
    platformFee: { type: Number, required: true },
  },
  { timestamps: true },
);

export const GiftCatalog = mongoose.model<IGiftCatalog>('GiftCatalog', GiftCatalogSchema);
export const GiftTransaction = mongoose.model<IGiftTransaction>('GiftTransaction', GiftTransactionSchema);
