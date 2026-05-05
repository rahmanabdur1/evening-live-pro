import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

/**
 * Generate a secure, unique RTMP stream key.
 * Format: <userId_prefix>_<random_hex>
 */
export const generateStreamKey = (userId: string): string => {
  const prefix = userId.slice(-6);
  const random = crypto.randomBytes(12).toString('hex');
  return `${prefix}_${random}`;
};

/**
 * Build the RTMP publish URL for a streamer.
 */
export const buildRtmpUrl = (rtmpServer: string, streamKey: string): string => {
  return `${rtmpServer}/${streamKey}`;
};

/**
 * Build the HLS playback URL for a viewer.
 */
export const buildHlsUrl = (hlsBase: string, streamKey: string): string => {
  return `${hlsBase}/${streamKey}.m3u8`;
};
