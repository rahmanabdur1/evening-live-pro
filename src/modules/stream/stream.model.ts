import mongoose, { Schema, Document } from 'mongoose';

export interface IStream extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  category: string;
  thumbnail?: string;
  streamKey: string;
  rtmpUrl: string;
  hlsUrl: string;
  status: 'idle' | 'live' | 'ended';
  viewerCount: number;
  peakViewerCount: number;
  totalViews: number;
  likeCount: number;
  duration: number; // seconds
  startedAt?: Date;
  endedAt?: Date;
  recordingUrl?: string;
  tags: string[];
  isAdult: boolean;
  createdAt: Date;
}

const StreamSchema = new Schema<IStream>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    category: { type: String, required: true, default: 'general' },
    thumbnail: { type: String },
    streamKey: { type: String, required: true, unique: true },
    rtmpUrl: { type: String, required: true },
    hlsUrl: { type: String, required: true },
    status: { type: String, enum: ['idle', 'live', 'ended'], default: 'idle' },
    viewerCount: { type: Number, default: 0 },
    peakViewerCount: { type: Number, default: 0 },
    totalViews: { type: Number, default: 0 },
    likeCount: { type: Number, default: 0 },
    duration: { type: Number, default: 0 },
    startedAt: { type: Date },
    endedAt: { type: Date },
    recordingUrl: { type: String },
    tags: [{ type: String }],
    isAdult: { type: Boolean, default: false },
  },
  { timestamps: true },
);

StreamSchema.index({ status: 1, createdAt: -1 });
StreamSchema.index({ userId: 1, status: 1 });
StreamSchema.index({ category: 1, status: 1 });

export const Stream = mongoose.model<IStream>('Stream', StreamSchema);
