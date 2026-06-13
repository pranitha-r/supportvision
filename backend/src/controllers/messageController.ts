import { Response } from 'express';
import { Types } from 'mongoose';
import { Message } from '../models/Message';
import { Session } from '../models/Session';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { AuthedRequest, UserRole } from '../types';

/** Ensures the requesting user may access a session's messages. */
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

/** POST /api/messages */
export const createMessage = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const { sessionId, content, fileId } = req.body;
  await assertSessionAccess(sessionId, user.sub, user.role);

  const message = await Message.create({
    sessionId,
    senderId: user.sub,
    senderName: user.name,
    content,
    fileId: fileId ? new Types.ObjectId(fileId) : undefined,
    timestamp: new Date(),
  });

  res.status(201).json({ success: true, message });
});

/** GET /api/messages/:sessionId */
export const getMessages = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const { sessionId } = req.params;
  await assertSessionAccess(sessionId, user.sub, user.role);

  const messages = await Message.find({ sessionId })
    .sort({ timestamp: 1 })
    .populate('fileId')
    .lean();
  res.json({ success: true, count: messages.length, messages });
});
