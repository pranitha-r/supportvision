import { randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { Session, ISession } from '../models/Session';
import { ApiError } from '../utils/ApiError';
import { SessionEventType, SessionStatus, UserRole } from '../types';
import { logSessionEvent } from './eventService';
import { emitToSession } from '../sockets/io';

/** Generates a cryptographically-random, URL-safe invite token. */
export function generateInviteToken(): string {
  return randomBytes(24).toString('base64url');
}

export interface CreateSessionParams {
  agentId: string;
  agentRole: UserRole;
  title: string;
}

export async function createSession({ agentId, title }: CreateSessionParams): Promise<ISession> {
  const session = await Session.create({
    sessionId: uuidv4(),
    title,
    agentId,
    inviteToken: generateInviteToken(),
    status: SessionStatus.Pending,
    participants: [{ userId: agentId, role: UserRole.Agent, connected: false }],
  });
  await logSessionEvent(session.sessionId, SessionEventType.SessionCreated, agentId, { title });
  return session;
}

export async function getSessionByToken(inviteToken: string): Promise<ISession> {
  const session = await Session.findOne({ inviteToken });
  if (!session) throw ApiError.notFound('Invalid invite token');
  if (session.status === SessionStatus.Ended) {
    throw ApiError.badRequest('This session has already ended');
  }
  return session;
}

export async function getSessionById(sessionId: string): Promise<ISession> {
  const session = await Session.findOne({ sessionId });
  if (!session) throw ApiError.notFound('Session not found');
  return session;
}

/**
 * Attaches a customer to a session (first customer to validate the token wins
 * the customer slot) and records the join event.
 */
export async function joinSessionAsCustomer(
  inviteToken: string,
  customerId: string
): Promise<ISession> {
  const session = await getSessionByToken(inviteToken);

  if (!session.customerId) {
    session.customerId = customerId as unknown as ISession['customerId'];
  }

  const existing = session.participants.find((p) => p.userId.toString() === customerId);
  if (!existing) {
    session.participants.push({
      userId: customerId as unknown as ISession['participants'][number]['userId'],
      role: UserRole.Customer,
      connected: false,
    });
  }
  await session.save();
  await logSessionEvent(session.sessionId, SessionEventType.ParticipantJoined, customerId, {
    role: UserRole.Customer,
  });
  return session;
}

/** Ends a session, computing its final duration. */
export async function endSession(sessionId: string, actorId: string): Promise<ISession> {
  const session = await getSessionById(sessionId);
  if (session.status === SessionStatus.Ended) return session;

  session.status = SessionStatus.Ended;
  session.endTime = new Date();
  const start = session.startTime ?? session.createdAt;
  session.duration = Math.max(0, Math.round((session.endTime.getTime() - start.getTime()) / 1000));
  session.participants.forEach((p) => {
    if (p.connected) {
      p.connected = false;
      p.leaveTime = session.endTime;
    }
  });
  await session.save();
  await logSessionEvent(sessionId, SessionEventType.SessionEnded, actorId, {
    duration: session.duration,
  });
  emitToSession(sessionId, 'sessionEnded', { sessionId, duration: session.duration });
  return session;
}
