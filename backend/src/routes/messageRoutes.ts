import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createMessage, getMessages } from '../controllers/messageController';
import { createMessageSchema } from '../utils/validators';

const router = Router();

router.use(authenticate);
router.post('/', validateBody(createMessageSchema), createMessage);
router.get('/:sessionId', getMessages);

export default router;
