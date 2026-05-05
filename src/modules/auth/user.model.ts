import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  role: 'user' | 'streamer' | 'admin';
  avatar?: string;
  bio?: string;
  walletBalance: number;
  totalEarnings: number;
  followerCount: number;
  followingCount: number;
  streamKey?: string;
  isVerified: boolean;
  isBanned: boolean;
  banReason?: string;
  refreshToken?: string;
  pushTokens: string[];
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const UserSchema = new Schema<IUser>(
  {
    username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 30 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['user', 'streamer', 'admin'], default: 'user' },
    avatar: { type: String, default: '' },
    bio: { type: String, maxlength: 200, default: '' },
    walletBalance: { type: Number, default: 0, min: 0 },
    totalEarnings: { type: Number, default: 0, min: 0 },
    followerCount: { type: Number, default: 0 },
    followingCount: { type: Number, default: 0 },
    streamKey: { type: String, unique: true, sparse: true },
    isVerified: { type: Boolean, default: false },
    isBanned: { type: Boolean, default: false },
    banReason: { type: String },
    refreshToken: { type: String, select: false },
    pushTokens: [{ type: String }],
  },
  { timestamps: true },
);

// Indexes
UserSchema.index({ username: 'text', bio: 'text' });
UserSchema.index({ role: 1 });
UserSchema.index({ isBanned: 1 });

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

UserSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive fields from JSON
UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.refreshToken;
    return ret;
  },
});

export const User = mongoose.model<IUser>('User', UserSchema);
