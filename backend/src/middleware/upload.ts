import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { randomBytes } from 'crypto';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

// Allowed upload types: PDF, DOCX, PNG, JPG.
const ALLOWED_MIME = new Set<string>([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
]);

const ALLOWED_EXT = new Set<string>(['.pdf', '.docx', '.png', '.jpg', '.jpeg']);

const filesDir = path.join(env.uploadDirAbsolute, 'files');
fs.mkdirSync(filesDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, filesDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${randomBytes(8).toString('hex')}${ext}`;
    cb(null, unique);
  },
});

export const uploadFile = multer({
  storage,
  limits: { fileSize: env.maxFileSizeBytes },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIME.has(file.mimetype) && ALLOWED_EXT.has(ext)) {
      cb(null, true);
    } else {
      cb(ApiError.badRequest('Unsupported file type. Allowed: PDF, DOCX, PNG, JPG'));
    }
  },
});
