import { Router } from 'express';
import authRoutes from './authRoutes';
import sessionRoutes from './sessionRoutes';
import messageRoutes from './messageRoutes';
import fileRoutes from './fileRoutes';
import recordingRoutes from './recordingRoutes';
import adminRoutes from './adminRoutes';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', service: 'supportvision-api' }));

router.use('/auth', authRoutes);
router.use('/sessions', sessionRoutes);
router.use('/messages', messageRoutes);
router.use('/files', fileRoutes);
router.use('/recordings', recordingRoutes);
router.use('/admin', adminRoutes);

export default router;
