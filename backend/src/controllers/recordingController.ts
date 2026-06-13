import fs from 'fs';
import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { AuthedRequest, UserRole } from '../types';
import { Session } from '../models/Session';
import {
  getRecordingById,
  listRecordings,
  startRecording,
  stopRecording,
} from '../services/recordingService';

async function assertAgentOwnsSession(sessionId: string, req: AuthedRequest) {
  const user = req.user!;
  const session = await Session.findOne({ sessionId }).lean();
  if (!session) throw ApiError.notFound('Session not found');
  if (user.role !== UserRole.Admin && session.agentId.toString() !== user.sub) {
    throw ApiError.forbidden('Only the owning agent or an admin can manage recordings');
  }
}

/** POST /api/recordings/start  (Agent/Admin) */
export const start = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { sessionId } = req.body;
  await assertAgentOwnsSession(sessionId, req);
  const recording = await startRecording(sessionId, req.user!.sub);
  res.status(201).json({ success: true, recording });
});

/** POST /api/recordings/stop  (Agent/Admin) */
export const stop = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { sessionId } = req.body;
  await assertAgentOwnsSession(sessionId, req);
  const recording = await stopRecording(sessionId, req.user!.sub);
  res.json({ success: true, recording });
});

/** GET /api/recordings?sessionId=...  – list recordings */
export const list = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId : undefined;

  if (sessionId) await assertSessionVisible(sessionId, req);
  else if (user.role !== UserRole.Admin) {
    // Non-admins without a sessionId: restrict to their own sessions.
    const own = await Session.find(
      user.role === UserRole.Agent ? { agentId: user.sub } : { 'participants.userId': user.sub }
    )
      .select('sessionId')
      .lean();
    const ids = own.map((s) => s.sessionId);
    const recordings = await listRecordings();
    return res.json({
      success: true,
      recordings: recordings.filter((r) => ids.includes(r.sessionId)),
    });
  }

  const recordings = await listRecordings(sessionId);
  res.json({ success: true, recordings });
});

async function assertSessionVisible(sessionId: string, req: AuthedRequest) {
  const user = req.user!;
  const session = await Session.findOne({ sessionId }).lean();
  if (!session) throw ApiError.notFound('Session not found');
  if (user.role === UserRole.Admin) return;
  const visible =
    session.agentId.toString() === user.sub ||
    session.customerId?.toString() === user.sub ||
    session.participants.some((p) => p.userId.toString() === user.sub);
  if (!visible) throw ApiError.forbidden('You do not have access to this session');
}

/** GET /api/recordings/:id  – download recording file */
export const download = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const recording = await getRecordingById(req.params.id);
  if (!recording) throw ApiError.notFound('Recording not found');
  await assertSessionVisible(recording.sessionId, req);

  if (!recording.filePath || !fs.existsSync(recording.filePath)) {
    throw ApiError.notFound('Recording file is not available');
  }
  res.download(recording.filePath, recording.fileName ?? `${recording.id}.webm`);
});
