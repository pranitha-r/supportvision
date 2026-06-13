import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  create,
  end,
  getOne,
  join,
  list,
  validateToken,
} from '../controllers/sessionController';
import {
  createSessionSchema,
  endSessionSchema,
  joinSessionSchema,
} from '../utils/validators';
import { UserRole } from '../types';

const router = Router();

// Public token validation (used by the customer join page before login is enforced).
router.get('/token/:token', validateToken);

router.use(authenticate);

router.post('/', authorize(UserRole.Agent, UserRole.Admin), validateBody(createSessionSchema), create);
router.get('/', list);
router.post('/join', authorize(UserRole.Customer, UserRole.Admin), validateBody(joinSessionSchema), join);
router.post('/end', authorize(UserRole.Agent, UserRole.Admin), validateBody(endSessionSchema), end);
router.get('/:id', getOne);

export default router;
