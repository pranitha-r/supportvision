import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { allSessions, analytics, forceEnd, sessionLogs } from '../controllers/adminController';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate, authorize(UserRole.Admin));

router.get('/sessions', allSessions);
router.get('/analytics', analytics);
router.post('/sessions/:id/force-end', forceEnd);
router.get('/sessions/:id/logs', sessionLogs);

export default router;
