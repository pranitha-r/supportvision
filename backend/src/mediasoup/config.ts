import { types as mediasoupTypes } from 'mediasoup';
import { env } from '../config/env';

/**
 * Static mediasoup configuration: worker settings, router media codecs and
 * WebRTC transport options. Audio (Opus) + Video (VP8/VP9/H264) are supported.
 */
export const workerSettings: mediasoupTypes.WorkerSettings = {
  logLevel: 'warn',
  logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp'],
  rtcMinPort: env.mediasoup.minPort,
  rtcMaxPort: env.mediasoup.maxPort,
};

export const routerMediaCodecs: mediasoupTypes.RouterRtpCodecCapability[] = [
  {
    kind: 'audio',
    mimeType: 'audio/opus',
    clockRate: 48000,
    channels: 2,
  },
  {
    kind: 'video',
    mimeType: 'video/VP8',
    clockRate: 90000,
    parameters: { 'x-google-start-bitrate': 1000 },
  },
  {
    kind: 'video',
    mimeType: 'video/VP9',
    clockRate: 90000,
    parameters: { 'profile-id': 2, 'x-google-start-bitrate': 1000 },
  },
  {
    kind: 'video',
    mimeType: 'video/H264',
    clockRate: 90000,
    parameters: {
      'packetization-mode': 1,
      'profile-level-id': '42e01f',
      'level-asymmetry-allowed': 1,
      'x-google-start-bitrate': 1000,
    },
  },
];

/** Listen infos for WebRTC transports (UDP preferred, TCP fallback). */
export const webRtcListenInfos: mediasoupTypes.TransportListenInfo[] = [
  {
    protocol: 'udp',
    ip: env.mediasoup.listenIp,
    announcedAddress: env.mediasoup.announcedIp,
  },
  {
    protocol: 'tcp',
    ip: env.mediasoup.listenIp,
    announcedAddress: env.mediasoup.announcedIp,
  },
];

export const initialAvailableOutgoingBitrate = 1_000_000;
