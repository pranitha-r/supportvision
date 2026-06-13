import { Response } from 'express';
import { env } from '../config/env';
import { Session } from '../models/Session';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { AuthedRequest, SessionStatus, UserRole } from '../types';
import {
  createSession,
  endSession,
  getSessionById,
  joinSessionAsCustomer,
} from '../services/sessionService';
import { getSessionEvents } from '../services/eventService';

function inviteUrl(token: string): string {
  const base = env.clientOrigins[0] ?? 'http://localhost:5173';
  return `${base.replace(/\/$/, '')}/join/${token}`;
}

/** POST /api/sessions  (Agent/Admin) */
export const create = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const session = await createSession({
    agentId: user.sub,
    agentRole: user.role,
    title: req.body.title,
  });
  res.status(201).json({
    success: true,
    session,
    inviteToken: session.inviteToken,
    inviteUrl: inviteUrl(session.inviteToken),
  });
});

/**
 * GET /api/sessions
 * Agents see their own sessions; Admins see everything; Customers see sessions
 * they participate in. Supports `?status=active|pending|ended`.
 */
export const list = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const filter: Record<string, unknown> = {};

  if (user.role === UserRole.Agent) filter.agentId = user.sub;
  else if (user.role === UserRole.Customer) filter['participants.userId'] = user.sub;
  // Admin: no filter

  if (typeof req.query.status === 'string') filter.status = req.query.status;

  const sessions = await Session.find(filter)
    .sort({ createdAt: -1 })
    .populate('agentId', 'name email role')
    .populate('customerId', 'name email role')
    .lean();

  res.json({ success: true, count: sessions.length, sessions });
});

/** GET /api/sessions/:id  (id == sessionId) */
export const getOne = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const session = await Session.findOne({ sessionId: req.params.id })
    .populate('agentId', 'name email role')
    .populate('customerId', 'name email role')
    .lean();
  if (!session) throw ApiError.notFound('Session not found');

  const isParticipant = session.participants.some((p) => p.userId.toString() === user.sub);
  const isOwner = session.agentId && (session.agentId as { _id?: unknown })._id?.toString() === user.sub;
  if (user.role !== UserRole.Admin && !isParticipant && !isOwner) {
    throw ApiError.forbidden('You do not have access to this session');
  }

  const events = await getSessionEvents(req.params.id);
  res.json({ success: true, session, events });
});

/** POST /api/sessions/join  (Customer validates token & joins) */
export const join = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const session = await joinSessionAsCustomer(req.body.inviteToken, user.sub);
  res.json({ success: true, session, sessionId: session.sessionId });
});

/** POST /api/sessions/end  (Agent/Admin) */
export const end = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = req.user!;
  const session = await getSessionById(req.body.sessionId);

  if (user.role !== UserRole.Admin && session.agentId.toString() !== user.sub) {
    throw ApiError.forbidden('Only the owning agent or an admin can end this session');
  }
  const ended = await endSession(req.body.sessionId, user.sub);
  res.json({ success: true, session: ended });
});

/** GET /api/sessions/token/:token  (public token validation for join page) */
export const validateToken = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const session = await Session.findOne({ inviteToken: req.params.token })
    .populate('agentId', 'name')
    .lean();
  if (!session) throw ApiError.notFound('Invalid invite token');
  if (session.status === SessionStatus.Ended) throw ApiError.badRequest('This session has ended');
  res.json({
    success: true,
    valid: true,
    session: { sessionId: session.sessionId, title: session.title, agent: session.agentId },
  });
});
