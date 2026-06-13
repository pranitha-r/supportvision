import { Router } from 'express';

const router = Router();

/**
 * Health check endpoint.
 */
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Placeholder for auth routes.
 */
router.get('/auth/test', (req, res) => {
  res.json({ message: 'Auth routes not yet implemented' });
});

/**
 * Placeholder for session routes.
 */
router.get('/sessions', (req, res) => {
  res.json({ message: 'Session routes not yet implemented' });
});

export default router;
