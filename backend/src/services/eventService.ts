import { Types } from 'mongoose';
import { SessionEvent } from '../models/SessionEvent';
import { SessionEventType } from '../types';
import { logger } from '../utils/logger';

/**
 * Records a session lifecycle event for the audit log / admin "View logs".
 * Failures are swallowed (logging must never break the main flow).
 */
export async function logSessionEvent(
  sessionId: string,
  eventType: SessionEventType,
  actorId?: string | Types.ObjectId,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    await SessionEvent.create({
      sessionId,
      eventType,
      actorId: actorId ? new Types.ObjectId(actorId) : undefined,
      metadata,
      timestamp: new Date(),
    });
  } catch (err) {
    logger.warn('Failed to write session event', err);
  }
}

export function getSessionEvents(sessionId: string) {
  return SessionEvent.find({ sessionId }).sort({ timestamp: 1 }).lean();
}
