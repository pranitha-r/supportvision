import { Recording, IRecording } from '../models/Recording';
import { roomManager } from '../mediasoup/roomManager';
import { ActiveRecording, startRoomRecording, stopRoomRecording } from '../mediasoup/recorder';
import { ApiError } from '../utils/ApiError';
import { RecordingStatus, SessionEventType } from '../types';
import { logSessionEvent } from './eventService';
import { logger } from '../utils/logger';
import { emitToSession } from '../sockets/io';

/** In-memory registry of active ffmpeg recordings keyed by sessionId. */
const activeRecordings = new Map<string, ActiveRecording>();

export async function startRecording(sessionId: string, userId: string): Promise<IRecording> {
  if (activeRecordings.has(sessionId)) {
    throw ApiError.conflict('A recording is already in progress for this session');
  }
  const room = roomManager.getRoom(sessionId);
  if (!room) throw ApiError.badRequest('No active media room for this session');

  const recording = await Recording.create({
    sessionId,
    startedBy: userId,
    status: RecordingStatus.Recording,
    startedAt: new Date(),
  });

  try {
    const active = await startRoomRecording(room);
    activeRecordings.set(sessionId, active);
  } catch (err) {
    recording.status = RecordingStatus.Failed;
    await recording.save();
    throw ApiError.badRequest((err as Error).message);
  }

  await logSessionEvent(sessionId, SessionEventType.RecordingStarted, userId, {
    recordingId: recording.id,
  });
  emitToSession(sessionId, 'recordingStatus', {
    recordingId: recording.id,
    status: RecordingStatus.Recording,
  });
  return recording;
}

export async function stopRecording(sessionId: string, userId: string): Promise<IRecording> {
  const active = activeRecordings.get(sessionId);
  const recording = await Recording.findOne({ sessionId, status: RecordingStatus.Recording }).sort({
    createdAt: -1,
  });
  if (!recording) throw ApiError.notFound('No active recording found for this session');

  recording.status = RecordingStatus.Processing;
  recording.stoppedAt = new Date();
  recording.durationSeconds = Math.round(
    (recording.stoppedAt.getTime() - recording.startedAt.getTime()) / 1000
  );
  await recording.save();

  await logSessionEvent(sessionId, SessionEventType.RecordingStopped, userId, {
    recordingId: recording.id,
  });
  emitToSession(sessionId, 'recordingStatus', {
    recordingId: recording.id,
    status: RecordingStatus.Processing,
  });

  if (!active) {
    recording.status = RecordingStatus.Failed;
    await recording.save();
    return recording;
  }

  activeRecordings.delete(sessionId);

  // Finalise asynchronously so the API responds quickly with "processing".
  void (async () => {
    try {
      const result = await stopRoomRecording(active);
      recording.filePath = result.filePath;
      recording.fileName = result.fileName;
      recording.mimeType = 'video/webm';
      recording.sizeBytes = result.sizeBytes;
      recording.status = result.sizeBytes > 0 ? RecordingStatus.Ready : RecordingStatus.Failed;
      await recording.save();
      emitToSession(sessionId, 'recordingStatus', {
        recordingId: recording.id,
        status: recording.status,
      });
      logger.info(`Recording ${recording.id} finalised (${result.sizeBytes} bytes)`);
    } catch (err) {
      logger.error('Failed to finalise recording', err);
      recording.status = RecordingStatus.Failed;
      await recording.save();
      emitToSession(sessionId, 'recordingStatus', {
        recordingId: recording.id,
        status: RecordingStatus.Failed,
      });
    }
  })();

  return recording;
}

export function listRecordings(sessionId?: string) {
  const filter = sessionId ? { sessionId } : {};
  return Recording.find(filter).sort({ createdAt: -1 }).lean();
}

export function getRecordingById(id: string) {
  return Recording.findById(id);
}
