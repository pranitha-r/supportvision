import { ChildProcess, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { types as mediasoupTypes } from 'mediasoup';
import { Room } from './Room';
import { env } from '../config/env';
import { logger } from '../utils/logger';

/**
 * Server-side recorder. Media is pulled OUT of the mediasoup router via
 * PlainTransports (so it genuinely passes through our SFU) and piped into a
 * single ffmpeg process that muxes audio + video into a .webm file on disk.
 */

let nextRtpPort = 50000; // dedicated range for plain-transport <-> ffmpeg
function allocPort(): number {
  const port = nextRtpPort;
  nextRtpPort += 2;
  if (nextRtpPort > 59000) nextRtpPort = 50000;
  return port;
}

interface RecordingTrack {
  remoteRtpPort: number;
  transport: mediasoupTypes.PlainTransport;
  consumer: mediasoupTypes.Consumer;
}

export interface ActiveRecording {
  sessionId: string;
  process: ChildProcess;
  tracks: RecordingTrack[];
  filePath: string;
  fileName: string;
}

const recordingsDir = path.join(env.uploadDirAbsolute, 'recordings');
fs.mkdirSync(recordingsDir, { recursive: true });

/** Picks the first available audio and video producer in the room to record. */
function pickProducers(room: Room): mediasoupTypes.Producer[] {
  const chosen: mediasoupTypes.Producer[] = [];
  let haveAudio = false;
  let haveVideo = false;
  for (const peer of room.peers.values()) {
    for (const producer of peer.producers.values()) {
      if (producer.kind === 'audio' && !haveAudio) {
        chosen.push(producer);
        haveAudio = true;
      } else if (producer.kind === 'video' && !haveVideo) {
        chosen.push(producer);
        haveVideo = true;
      }
    }
  }
  return chosen;
}

async function createPlainTransport(room: Room): Promise<mediasoupTypes.PlainTransport> {
  return room.router.createPlainTransport({
    listenInfo: {
      protocol: 'udp',
      ip: env.mediasoup.listenIp,
      announcedAddress: env.mediasoup.announcedIp,
    },
    rtcpMux: true,
    comedia: false,
  });
}

/** Builds an SDP file describing the RTP streams ffmpeg should ingest. */
function buildSdp(tracks: Array<{ kind: string; port: number; consumer: mediasoupTypes.Consumer }>): string {
  const lines: string[] = [
    'v=0',
    'o=- 0 0 IN IP4 127.0.0.1',
    's=SupportVision Recording',
    'c=IN IP4 127.0.0.1',
    't=0 0',
  ];

  for (const { port, consumer } of tracks) {
    const codec = consumer.rtpParameters.codecs[0];
    const payloadType = codec.payloadType;
    const kind = consumer.kind;
    const rtpmap = `${codec.mimeType.split('/')[1]}/${codec.clockRate}${
      codec.channels && codec.channels > 1 ? `/${codec.channels}` : ''
    }`;
    lines.push(`m=${kind} ${port} RTP/AVP ${payloadType}`);
    lines.push(`a=rtpmap:${payloadType} ${rtpmap}`);
    if (codec.parameters && Object.keys(codec.parameters).length > 0) {
      const fmtp = Object.entries(codec.parameters)
        .map(([k, v]) => `${k}=${v}`)
        .join(';');
      lines.push(`a=fmtp:${payloadType} ${fmtp}`);
    }
    lines.push('a=recvonly');
  }
  return lines.join('\n') + '\n';
}

/**
 * Starts recording the room. Returns the active recording handle and the
 * destination file metadata. Throws if there are no producers to record.
 */
export async function startRoomRecording(room: Room): Promise<ActiveRecording> {
  const producers = pickProducers(room);
  if (producers.length === 0) {
    throw new Error('No active media to record yet. Ask a participant to enable camera/mic first.');
  }

  const tracks: RecordingTrack[] = [];
  const sdpTracks: Array<{ kind: string; port: number; consumer: mediasoupTypes.Consumer }> = [];

  for (const producer of producers) {
    const transport = await createPlainTransport(room);
    const remoteRtpPort = allocPort();
    await transport.connect({ ip: '127.0.0.1', port: remoteRtpPort });

    const consumer = await transport.consume({
      producerId: producer.id,
      rtpCapabilities: room.router.rtpCapabilities,
      paused: true,
    });

    tracks.push({ remoteRtpPort, transport, consumer });
    sdpTracks.push({ kind: producer.kind, port: remoteRtpPort, consumer });
  }

  const fileName = `${room.sessionId}-${Date.now()}.webm`;
  const filePath = path.join(recordingsDir, fileName);
  const sdpPath = path.join(recordingsDir, `${room.sessionId}-${Date.now()}.sdp`);
  fs.writeFileSync(sdpPath, buildSdp(sdpTracks));

  const args = [
    '-protocol_whitelist', 'pipe,udp,rtp,file',
    '-fflags', '+genpts',
    '-analyzeduration', '5000000',
    '-probesize', '5000000',
    '-i', sdpPath,
    '-map', '0',
    '-c:v', 'libvpx',
    '-deadline', 'realtime',
    '-cpu-used', '4',
    '-b:v', '1M',
    '-c:a', 'libopus',
    '-y', filePath,
  ];

  const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stderr?.on('data', (d) => logger.debug(`[ffmpeg] ${d.toString().trim()}`));
  proc.on('error', (err) => logger.error('ffmpeg spawn error', err));

  // Give ffmpeg a moment to bind its UDP ports before media flows.
  await new Promise((resolve) => setTimeout(resolve, 800));
  for (const { consumer } of tracks) {
    await consumer.resume();
  }

  logger.info(`Recording started for session ${room.sessionId} -> ${fileName}`);
  return { sessionId: room.sessionId, process: proc, tracks, filePath, fileName };
}

/** Gracefully stops an active recording, returning file stats once flushed. */
export async function stopRoomRecording(
  active: ActiveRecording
): Promise<{ filePath: string; fileName: string; sizeBytes: number }> {
  return new Promise((resolve) => {
    const finalize = () => {
      for (const t of active.tracks) {
        t.consumer.close();
        t.transport.close();
      }
      let sizeBytes = 0;
      try {
        sizeBytes = fs.statSync(active.filePath).size;
      } catch {
        sizeBytes = 0;
      }
      resolve({ filePath: active.filePath, fileName: active.fileName, sizeBytes });
    };

    active.process.once('close', finalize);
    // Ask ffmpeg to flush & finalise the container.
    try {
      active.process.kill('SIGINT');
    } catch {
      finalize();
    }
    // Safety timeout in case ffmpeg hangs.
    setTimeout(() => {
      try {
        active.process.kill('SIGKILL');
      } catch {
        /* ignore */
      }
    }, 5000);
  });
}
