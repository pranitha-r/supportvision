import { Response } from 'express';
import { Session } from '../models/Session';
import { asyncHandler } from '../utils/asyncHandler';
import { AuthedRequest, SessionStatus } from '../types';
import { roomManager } from '../mediasoup/roomManager';
import { endSession } from '../services/sessionService';
import { getSessionEvents } from '../services/eventService';
import { ApiError } from '../utils/ApiError';

/** GET /api/admin/sessions  – all sessions (live first) */
export const allSessions = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const sessions = await Session.find()
    .sort({ status: 1, createdAt: -1 })
    .populate('agentId', 'name email')
    .populate('customerId', 'name email')
    .lean();
  res.json({ success: true, count: sessions.length, sessions });
});

/** GET /api/admin/analytics  – aggregate analytics for the dashboard */
export const analytics = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const [active, completed, pending, durationAgg] = await Promise.all([
    Session.countDocuments({ status: SessionStatus.Active }),
    Session.countDocuments({ status: SessionStatus.Ended }),
    Session.countDocuments({ status: SessionStatus.Pending }),
    Session.aggregate([
      { $match: { status: SessionStatus.Ended } },
      { $group: { _id: null, avg: { $avg: '$duration' }, total: { $sum: '$duration' } } },
    ]),
  ]);

  res.json({
    success: true,
    analytics: {
      activeSessions: active,
      completedSessions: completed,
      pendingSessions: pending,
      averageDurationSeconds: Math.round(durationAgg[0]?.avg ?? 0),
      totalDurationSeconds: Math.round(durationAgg[0]?.total ?? 0),
      liveMediaRooms: roomManager.activeRoomCount,
    },
  });
});

/** POST /api/admin/sessions/:id/force-end */
export const forceEnd = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const session = await Session.findOne({ sessionId: req.params.id });
  if (!session) throw ApiError.notFound('Session not found');
  const ended = await endSession(session.sessionId, req.user!.sub);
  roomManager.closeRoom(session.sessionId);
  res.json({ success: true, session: ended });
});

/** GET /api/admin/sessions/:id/logs */
export const sessionLogs = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const events = await getSessionEvents(req.params.id);
  res.json({ success: true, count: events.length, events });
});
