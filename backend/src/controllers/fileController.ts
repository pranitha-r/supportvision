import fs from 'fs';
import { Response } from 'express';
import { FileModel } from '../models/File';
import { Session } from '../models/Session';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { AuthedRequest, SessionEventType, UserRole } from '../types';
import { logSessionEvent } from '../services/eventService';

async function assertSessionAccess(sessionId: string, userId: string, role: UserRole) {
  const session = await Session.findOne({ sessionId }).lean();
  if (!session) throw ApiError.notFound('Session not found');
  if (role === UserRole.Admin) return session;
  const isParticipant =
    session.agentId.toString() === userId ||
    session.customerId?.toString() === userId ||
    session.participants.some((p) => p.userId.toString() === userId);
  if (!isParticipant) throw ApiError.forbidden('You do not have access to this session');
  return session;
}

/** POST /api/files/upload  (multipart: field `file`, body: sessionId) */
export const upload = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const sessionId = req.body.sessionId as string;
  if (!sessionId) throw ApiError.badRequest('sessionId is required');
  if (!req.file) throw ApiError.badRequest('No file uploaded');

  await assertSessionAccess(sessionId, user.sub, user.role);

  const file = await FileModel.create({
    sessionId,
    uploaderId: user.sub,
    uploaderName: user.name,
    fileName: req.file.originalname,
    storedName: req.file.filename,
    filePath: req.file.path,
    mimeType: req.file.mimetype,
    sizeBytes: req.file.size,
  });

  await logSessionEvent(sessionId, SessionEventType.FileShared, user.sub, {
    fileId: file.id,
    fileName: file.fileName,
  });

  res.status(201).json({ success: true, file });
});

/** GET /api/files/session/:sessionId  – list files for a session */
export const listBySession = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  await assertSessionAccess(req.params.sessionId, user.sub, user.role);
  const files = await FileModel.find({ sessionId: req.params.sessionId }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, count: files.length, files });
});

/** GET /api/files/:id  – download a file */
export const download = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const file = await FileModel.findById(req.params.id).lean();
  if (!file) throw ApiError.notFound('File not found');
  await assertSessionAccess(file.sessionId, user.sub, user.role);

  if (!fs.existsSync(file.filePath)) throw ApiError.notFound('File no longer exists on disk');
  res.download(file.filePath, file.fileName);
});
