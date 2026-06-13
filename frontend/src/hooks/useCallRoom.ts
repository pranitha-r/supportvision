import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { getSocket } from '../services/socket';
import { MediasoupClient } from '../services/mediasoupClient';
import { RemoteStream } from '../types';

interface ProducerInfo {
  producerId: string;
  peerId: string;
  kind: 'audio' | 'video';
  displayName: string;
}

interface JoinResponse {
  rtpCapabilities: import('mediasoup-client/types').RtpCapabilities;
  producers: ProducerInfo[];
  participants: Array<{ peerId: string; userId: string; displayName: string; role: string }>;
  reconnected: boolean;
}

export interface CallRoomState {
  localStream: MediaStream | null;
  remoteStreams: RemoteStream[];
  micEnabled: boolean;
  camEnabled: boolean;
  connected: boolean;
  joining: boolean;
  toggleMic: () => void;
  toggleCam: () => void;
  leave: () => void;
}

/**
 * Manages the full WebRTC lifecycle for a call: capturing local media,
 * producing it through the SFU, and consuming every remote producer. All media
 * flows through the mediasoup server (no peer-to-peer).
 */
export function useCallRoom(sessionId: string, enabled: boolean): CallRoomState {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([]);
  const [micEnabled, setMicEnabled] = useState(true);
  const [camEnabled, setCamEnabled] = useState(true);
  const [connected, setConnected] = useState(false);
  const [joining, setJoining] = useState(true);

  const clientRef = useRef<MediasoupClient | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const audioProducerId = useRef<string | null>(null);
  const videoProducerId = useRef<string | null>(null);
  const producerPeerMap = useRef<Map<string, { peerId: string; displayName: string }>>(new Map());
  const consumerPeerMap = useRef<Map<string, string>>(new Map());

  /** Adds a consumed track to the remote stream bucket for its peer. */
  const attachTrack = useCallback(
    (peerId: string, displayName: string, track: MediaStreamTrack, consumerId: string) => {
      consumerPeerMap.current.set(consumerId, peerId);
      setRemoteStreams((prev) => {
        const existing = prev.find((r) => r.peerId === peerId);
        if (existing) {
          existing.stream.addTrack(track);
          return prev.map((r) =>
            r.peerId === peerId
              ? {
                  ...r,
                  hasVideo: r.hasVideo || track.kind === 'video',
                  hasAudio: r.hasAudio || track.kind === 'audio',
                  videoEnabled: track.kind === 'video' ? true : r.videoEnabled,
                  audioEnabled: track.kind === 'audio' ? true : r.audioEnabled,
                }
              : r
          );
        }
        const stream = new MediaStream();
        stream.addTrack(track);
        return [
          ...prev,
          {
            peerId,
            displayName,
            stream,
            hasVideo: track.kind === 'video',
            hasAudio: track.kind === 'audio',
            videoEnabled: track.kind === 'video',
            audioEnabled: track.kind === 'audio',
          },
        ];
      });
    },
    []
  );

  const consumeProducer = useCallback(
    async (info: ProducerInfo) => {
      const client = clientRef.current;
      if (!client) return;
      try {
        producerPeerMap.current.set(info.producerId, {
          peerId: info.peerId,
          displayName: info.displayName,
        });
        const consumer = await client.consume(info.producerId);
        attachTrack(info.peerId, info.displayName, consumer.track, consumer.id);
      } catch (err) {
        console.error('consume failed', err);
      }
    },
    [attachTrack]
  );

  const leave = useCallback(() => {
    const socket = getSocket();
    socket.emit('leaveRoom');
    clientRef.current?.close();
    clientRef.current = null;
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setLocalStream(null);
    setRemoteStreams([]);
    setConnected(false);
  }, []);

  const toggleMic = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !micEnabled;
    stream.getAudioTracks().forEach((t) => (t.enabled = next));
    setMicEnabled(next);
    getSocket().emit('mediaStateChange', { kind: 'audio', enabled: next });
  }, [micEnabled]);

  const toggleCam = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const next = !camEnabled;
    stream.getVideoTracks().forEach((t) => (t.enabled = next));
    setCamEnabled(next);
    getSocket().emit('mediaStateChange', { kind: 'video', enabled: next });
  }, [camEnabled]);

  useEffect(() => {
    if (!enabled || !sessionId) return;
    let cancelled = false;
    const socket = getSocket();
    const client = new MediasoupClient();
    clientRef.current = client;

    async function start() {
      try {
        setJoining(true);
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        setLocalStream(stream);

        const join = await new Promise<JoinResponse>((resolve, reject) => {
          socket.emit('joinRoom', { sessionId }, (res: JoinResponse & { error?: string }) => {
            if (res?.error) reject(new Error(res.error));
            else resolve(res);
          });
        });

        await client.load(join.rtpCapabilities);
        await client.createSendTransport();
        await client.createRecvTransport();

        const audioTrack = stream.getAudioTracks()[0];
        const videoTrack = stream.getVideoTracks()[0];
        if (audioTrack) {
          const p = await client.produce(audioTrack, { mediaType: 'audio' });
          audioProducerId.current = p.id;
        }
        if (videoTrack) {
          const p = await client.produce(videoTrack, { mediaType: 'video' });
          videoProducerId.current = p.id;
        }

        for (const info of join.producers) {
          await consumeProducer(info);
        }

        if (!cancelled) {
          setConnected(true);
          setJoining(false);
          if (join.reconnected) toast.success('Reconnected to the session');
        }
      } catch (err) {
        if (!cancelled) {
          setJoining(false);
          toast.error((err as Error).message || 'Failed to join the call');
        }
      }
    }

    const onNewProducer = (info: ProducerInfo) => void consumeProducer(info);
    const onPeerLeft = ({ peerId }: { peerId: string }) => {
      setRemoteStreams((prev) => prev.filter((r) => r.peerId !== peerId));
    };
    const onMediaStateChange = ({
      peerId,
      kind,
      enabled: on,
    }: {
      peerId: string;
      kind: 'audio' | 'video';
      enabled: boolean;
    }) => {
      setRemoteStreams((prev) =>
        prev.map((r) =>
          r.peerId === peerId
            ? {
                ...r,
                audioEnabled: kind === 'audio' ? on : r.audioEnabled,
                videoEnabled: kind === 'video' ? on : r.videoEnabled,
              }
            : r
        )
      );
    };
    const onProducerClosed = ({ peerId }: { peerId: string }) => {
      setRemoteStreams((prev) =>
        prev.map((r) => (r.peerId === peerId ? { ...r, videoEnabled: false } : r))
      );
    };

    socket.on('newProducer', onNewProducer);
    socket.on('peerLeft', onPeerLeft);
    socket.on('mediaStateChange', onMediaStateChange);
    socket.on('producerClosed', onProducerClosed);

    void start();

    return () => {
      cancelled = true;
      socket.off('newProducer', onNewProducer);
      socket.off('peerLeft', onPeerLeft);
      socket.off('mediaStateChange', onMediaStateChange);
      socket.off('producerClosed', onProducerClosed);
      client.close();
      clientRef.current = null;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, enabled]);

  return {
    localStream,
    remoteStreams,
    micEnabled,
    camEnabled,
    connected,
    joining,
    toggleMic,
    toggleCam,
    leave,
  };
}
