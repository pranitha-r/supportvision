import { Server as IOServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import { types as mediasoupTypes } from 'mediasoup';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { setIO } from './io';
import { AuthedSocket, socketAuth } from './socketAuth';
import { roomManager } from '../mediasoup/roomManager';
import { Peer } from '../mediasoup/Room';
import { Session } from '../models/Session';
import { Message } from '../models/Message';
import { SessionEventType, SessionStatus } from '../types';
import { logSessionEvent } from '../services/eventService';

const RECONNECT_GRACE_MS = 60_000;

/** Pending "participant left" timers keyed by `${sessionId}:${userId}`. */
const disconnectTimers = new Map<string, NodeJS.Timeout>();

/** Marks a DB participant connected/disconnected and (optionally) sets times. */
async function setParticipantConnected(
  sessionId: string,
  userId: string,
  connected: boolean,
  options: { setJoin?: boolean; setLeave?: boolean } = {}
): Promise<void> {
  const session = await Session.findOne({ sessionId });
  if (!session) return;
  const participant = session.participants.find((p) => p.userId.toString() === userId);
  if (participant) {
    participant.connected = connected;
    if (options.setJoin && !participant.joinTime) participant.joinTime = new Date();
    if (options.setLeave) participant.leaveTime = new Date();
  }
  if (connected && session.status === SessionStatus.Pending) {
    session.status = SessionStatus.Active;
    if (!session.startTime) session.startTime = new Date();
    await logSessionEvent(sessionId, SessionEventType.SessionStarted, userId);
  }
  await session.save();
}

export function initSocketServer(httpServer: HttpServer): IOServer {
  const io = new IOServer(httpServer, {
    cors: {
      origin: env.clientOrigins.length ? env.clientOrigins : true,
      credentials: true,
    },
    maxHttpBufferSize: 1e6,
  });
  setIO(io);

  io.use(socketAuth);

  io.on('connection', (socket) => {
    const authed = socket as AuthedSocket;
    const { user } = authed;
    logger.info(`Socket connected: ${socket.id} (${user.name}/${user.role})`);

    /* ----------------------------- Join room ----------------------------- */
    socket.on('joinRoom', async ({ sessionId }: { sessionId: string }, cb) => {
      try {
        const session = await Session.findOne({ sessionId });
        if (!session) return cb?.({ error: 'Session not found' });
        if (session.status === SessionStatus.Ended) return cb?.({ error: 'Session has ended' });

        const room = await roomManager.getOrCreateRoom(sessionId);
        socket.data.sessionId = sessionId;
        await socket.join(sessionId);

        // Cancel any pending "left" timer => this is a reconnection.
        const timerKey = `${sessionId}:${user.sub}`;
        const existingTimer = disconnectTimers.get(timerKey);
        const isReconnect = Boolean(existingTimer);
        if (existingTimer) {
          clearTimeout(existingTimer);
          disconnectTimers.delete(timerKey);
        }

        const peer = new Peer(socket.id, user.sub, user.name, user.role);
        room.addPeer(peer);
        await setParticipantConnected(sessionId, user.sub, true, { setJoin: true });

        // Existing producers so the newcomer can consume current media.
        const producers = room.listProducers(socket.id);
        const participants = Array.from(room.peers.values()).map((p) => ({
          peerId: p.id,
          userId: p.userId,
          displayName: p.displayName,
          role: p.role,
        }));

        cb?.({
          rtpCapabilities: room.rtpCapabilities,
          producers,
          participants,
          reconnected: isReconnect,
        });

        socket.to(sessionId).emit('peerJoined', {
          peerId: socket.id,
          userId: user.sub,
          displayName: user.name,
          role: user.role,
        });

        await logSessionEvent(
          sessionId,
          isReconnect ? SessionEventType.ParticipantReconnected : SessionEventType.ParticipantJoined,
          user.sub
        );
      } catch (err) {
        logger.error('joinRoom error', err);
        cb?.({ error: (err as Error).message });
      }
    });

    /* -------------------- Create WebRTC transport ------------------------ */
    socket.on(
      'createWebRtcTransport',
      async ({ direction }: { direction: 'send' | 'recv' }, cb) => {
        try {
          const sessionId = socket.data.sessionId;
          if (!sessionId) return cb?.({ error: 'Not in a room' });
          const room = roomManager.getRoom(sessionId);
          if (!room) return cb?.({ error: 'Room not found' });
          const params = await room.createWebRtcTransport(socket.id, direction);
          cb?.({ params });
        } catch (err) {
          cb?.({ error: (err as Error).message });
        }
      }
    );

    /* ------------------------ Connect transport -------------------------- */
    socket.on(
      'connectTransport',
      async (
        {
          transportId,
          dtlsParameters,
        }: { transportId: string; dtlsParameters: mediasoupTypes.DtlsParameters },
        cb
      ) => {
        try {
          const room = roomManager.getRoom(socket.data.sessionId ?? '');
          const peer = room?.getPeer(socket.id);
          const transport = peer?.transports.get(transportId);
          if (!transport) return cb?.({ error: 'Transport not found' });
          await transport.connect({ dtlsParameters });
          cb?.({ connected: true });
        } catch (err) {
          cb?.({ error: (err as Error).message });
        }
      }
    );

    /* ----------------------------- Produce ------------------------------- */
    socket.on(
      'produce',
      async (
        {
          transportId,
          kind,
          rtpParameters,
          appData,
        }: {
          transportId: string;
          kind: mediasoupTypes.MediaKind;
          rtpParameters: mediasoupTypes.RtpParameters;
          appData?: Record<string, unknown>;
        },
        cb
      ) => {
        try {
          const sessionId = socket.data.sessionId ?? '';
          const room = roomManager.getRoom(sessionId);
          const peer = room?.getPeer(socket.id);
          const transport = peer?.transports.get(transportId);
          if (!room || !peer || !transport) return cb?.({ error: 'Transport not found' });

          const producer = await transport.produce({
            kind,
            rtpParameters,
            appData: { ...appData, peerId: socket.id },
          });
          peer.producers.set(producer.id, producer);

          producer.on('transportclose', () => {
            producer.close();
            peer.producers.delete(producer.id);
          });

          cb?.({ id: producer.id });

          socket.to(sessionId).emit('newProducer', {
            producerId: producer.id,
            peerId: socket.id,
            kind,
            displayName: peer.displayName,
          });
        } catch (err) {
          cb?.({ error: (err as Error).message });
        }
      }
    );

    /* ----------------------------- Consume ------------------------------- */
    socket.on(
      'consume',
      async (
        {
          transportId,
          producerId,
          rtpCapabilities,
        }: {
          transportId: string;
          producerId: string;
          rtpCapabilities: mediasoupTypes.RtpCapabilities;
        },
        cb
      ) => {
        try {
          const sessionId = socket.data.sessionId ?? '';
          const room = roomManager.getRoom(sessionId);
          const peer = room?.getPeer(socket.id);
          const transport = peer?.transports.get(transportId);
          if (!room || !peer || !transport) return cb?.({ error: 'Transport not found' });

          if (!room.router.canConsume({ producerId, rtpCapabilities })) {
            return cb?.({ error: 'Cannot consume this producer' });
          }

          const consumer = await transport.consume({
            producerId,
            rtpCapabilities,
            paused: true, // resumed by client after handling
          });
          peer.consumers.set(consumer.id, consumer);

          consumer.on('transportclose', () => {
            peer.consumers.delete(consumer.id);
          });
          consumer.on('producerclose', () => {
            peer.consumers.delete(consumer.id);
            socket.emit('consumerClosed', { consumerId: consumer.id });
          });

          cb?.({
            params: {
              id: consumer.id,
              producerId,
              kind: consumer.kind,
              rtpParameters: consumer.rtpParameters,
            },
          });
        } catch (err) {
          cb?.({ error: (err as Error).message });
        }
      }
    );

    socket.on('resumeConsumer', async ({ consumerId }: { consumerId: string }, cb) => {
      try {
        const room = roomManager.getRoom(socket.data.sessionId ?? '');
        const consumer = room?.getPeer(socket.id)?.consumers.get(consumerId);
        await consumer?.resume();
        cb?.({ resumed: true });
      } catch (err) {
        cb?.({ error: (err as Error).message });
      }
    });

    /* ----------------- Camera / mic toggle (close producer) -------------- */
    socket.on('closeProducer', ({ producerId }: { producerId: string }) => {
      const sessionId = socket.data.sessionId ?? '';
      const peer = roomManager.getRoom(sessionId)?.getPeer(socket.id);
      const producer = peer?.producers.get(producerId);
      if (producer) {
        producer.close();
        peer?.producers.delete(producerId);
        socket.to(sessionId).emit('producerClosed', { producerId, peerId: socket.id });
      }
    });

    /** Participant status indicator (mute / camera off without closing track). */
    socket.on(
      'mediaStateChange',
      ({ kind, enabled }: { kind: 'audio' | 'video'; enabled: boolean }) => {
        const sessionId = socket.data.sessionId ?? '';
        socket.to(sessionId).emit('mediaStateChange', { peerId: socket.id, kind, enabled });
      }
    );

    /* ------------------------------- Chat -------------------------------- */
    socket.on(
      'chatMessage',
      async (
        { content, fileId }: { content: string; fileId?: string },
        cb
      ) => {
        try {
          const sessionId = socket.data.sessionId;
          if (!sessionId) return cb?.({ error: 'Not in a room' });
          if (!content || content.trim().length === 0) return cb?.({ error: 'Empty message' });

          const message = await Message.create({
            sessionId,
            senderId: user.sub,
            senderName: user.name,
            content: content.trim().slice(0, 4000),
            fileId: fileId || undefined,
            timestamp: new Date(),
          });
          const populated = await message.populate('fileId');
          io.to(sessionId).emit('chatMessage', populated.toJSON());
          cb?.({ ok: true });
        } catch (err) {
          cb?.({ error: (err as Error).message });
        }
      }
    );

    socket.on('typing', ({ isTyping }: { isTyping: boolean }) => {
      const sessionId = socket.data.sessionId ?? '';
      socket.to(sessionId).emit('typing', {
        peerId: socket.id,
        userId: user.sub,
        displayName: user.name,
        isTyping,
      });
    });

    /* ----------------------------- Leave --------------------------------- */
    socket.on('leaveRoom', async () => {
      await handleLeave(false);
    });

    socket.on('disconnect', async () => {
      logger.info(`Socket disconnected: ${socket.id}`);
      await handleLeave(true);
    });

    /**
     * Common leave/disconnect handler.
     * @param graceful When true (network disconnect) we keep the session alive
     *                 for RECONNECT_GRACE_MS before marking the participant left.
     */
    async function handleLeave(withGrace: boolean) {
      const sessionId = socket.data.sessionId;
      if (!sessionId) return;
      const room = roomManager.getRoom(sessionId);
      room?.removePeer(socket.id);
      socket.to(sessionId).emit('peerLeft', { peerId: socket.id, userId: user.sub });

      if (!withGrace) {
        await setParticipantConnected(sessionId, user.sub, false, { setLeave: true });
        await logSessionEvent(sessionId, SessionEventType.ParticipantLeft, user.sub);
        maybeCloseRoom(sessionId);
        return;
      }

      // Graceful: mark disconnected, keep session alive for the grace window.
      await setParticipantConnected(sessionId, user.sub, false);
      await logSessionEvent(sessionId, SessionEventType.ParticipantDisconnected, user.sub);
      socket.to(sessionId).emit('peerDisconnected', { peerId: socket.id, userId: user.sub });

      const timerKey = `${sessionId}:${user.sub}`;
      const existing = disconnectTimers.get(timerKey);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(async () => {
        disconnectTimers.delete(timerKey);
        await setParticipantConnected(sessionId, user.sub, false, { setLeave: true });
        await logSessionEvent(sessionId, SessionEventType.ParticipantLeft, user.sub);
        io.to(sessionId).emit('peerLeft', { peerId: socket.id, userId: user.sub, timedOut: true });
        maybeCloseRoom(sessionId);
      }, RECONNECT_GRACE_MS);
      disconnectTimers.set(timerKey, timer);
    }
  });

  /** Closes the media room if no peers remain (session itself stays in DB). */
  function maybeCloseRoom(sessionId: string) {
    const room = roomManager.getRoom(sessionId);
    if (room && room.peers.size === 0) {
      roomManager.closeRoom(sessionId);
    }
  }

  logger.info('Socket.IO server initialised');
  return io;
}
