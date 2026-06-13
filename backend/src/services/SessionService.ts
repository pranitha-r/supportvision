/**
 * Placeholder service for session management.
 */

import { Session, ISession } from '../models/Session';
import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger';

export class SessionService {
  async createSession(agentId: string): Promise<ISession> {
    try {
      const inviteToken = uuidv4();
      const inviteUrl = `${process.env.CLIENT_ORIGIN || 'http://localhost:8080'}/join/${inviteToken}`;

      const session = new Session({
        agentId,
        inviteToken,
        inviteUrl,
        status: 'active',
      });

      await session.save();
      logger.info(`Session created: ${session._id}`);
      return session;
    } catch (error) {
      logger.error('Failed to create session', error);
      throw error;
    }
  }

  async getSession(sessionId: string): Promise<ISession | null> {
    return Session.findById(sessionId);
  }
}

export const sessionService = new SessionService();
