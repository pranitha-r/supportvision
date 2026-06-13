/**
 * Placeholder controller for session endpoints.
 */

import { Request, Response, NextFunction } from 'express';
import { sessionService } from '../services/SessionService';

export async function createSession(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const agentId = req.body.agentId || 'agent-123';
    const session = await sessionService.createSession(agentId);
    res.status(201).json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
}

export async function getSession(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { sessionId } = req.params;
    const session = await sessionService.getSession(sessionId);
    if (!session) {
      res.status(404).json({ success: false, error: 'Session not found' });
      return;
    }
    res.json({ success: true, data: session });
  } catch (error) {
    next(error);
  }
}
