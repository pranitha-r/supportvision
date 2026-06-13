import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { download, list, start, stop } from '../controllers/recordingController';
import { recordingActionSchema } from '../utils/validators';
import { UserRole } from '../types';

const router = Router();

router.use(authenticate);

router.post('/start', authorize(UserRole.Agent, UserRole.Admin), validateBody(recordingActionSchema), start);
router.post('/stop', authorize(UserRole.Agent, UserRole.Admin), validateBody(recordingActionSchema), stop);
router.get('/', list);
router.get('/:id', download);

export default router;
