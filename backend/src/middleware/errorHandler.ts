import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { logger } from '../utils/logger';

/**
 * Custom error class for API errors.
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * 404 handler.
 */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`,
    statusCode: 404,
  });
}

/**
 * Global error handler.
 */
export const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) {
    logger.warn(`AppError: ${err.message}`, { statusCode: err.statusCode, code: err.code });
    res.status(err.statusCode).json({
      error: err.message,
      statusCode: err.statusCode,
      code: err.code,
    });
    return;
  }

  if (err instanceof Error) {
    logger.error('Unhandled error', err);
    res.status(500).json({
      error: 'Internal Server Error',
      message: process.env.NODE_ENV === 'development' ? err.message : 'An unexpected error occurred',
      statusCode: 500,
    });
    return;
  }

  logger.error('Unknown error', err);
  res.status(500).json({
    error: 'Internal Server Error',
    statusCode: 500,
  });
};
