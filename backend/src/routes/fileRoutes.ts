import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { uploadFile } from '../middleware/upload';
import { download, listBySession, upload } from '../controllers/fileController';

const router = Router();

router.use(authenticate);
router.post('/upload', uploadFile.single('file'), upload);
router.get('/session/:sessionId', listBySession);
router.get('/:id', download);

export default router;
