import { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';
import { env } from '../config/env';

/** 404 handler for unmatched routes. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
}

/* eslint-disable @typescript-eslint/no-unused-vars */
/** Centralised error-to-JSON translator. Must keep 4 args for Express. */
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      details: err.details,
    });
    return;
  }

  // Mongoose duplicate key
  if (typeof err === 'object' && err && (err as { code?: number }).code === 11000) {
    res.status(409).json({ success: false, message: 'Duplicate value violates a unique constraint' });
    return;
  }

  logger.error('Unhandled error', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(env.isProd ? {} : { error: (err as Error)?.message }),
  });
}
