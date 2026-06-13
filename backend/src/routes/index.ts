import { Router } from 'express';
import * as authController from '../controllers/AuthController';
import * as sessionController from '../controllers/SessionController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes
router.post('/auth/login', authController.login);
router.post('/auth/register', authController.register);

// Session routes
router.post('/sessions', authenticate, sessionController.createSession);
router.get('/sessions/:sessionId', sessionController.getSession);

export default router;
