import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

/**
 * Centralised, typed access to environment variables.
 * Throws early if a required variable is missing so the server fails fast.
 */
function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function int(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (Number.isNaN(parsed)) throw new Error(`Environment variable ${name} must be an integer`);
  return parsed;
}

const uploadDir = process.env.UPLOAD_DIR ?? 'src/uploads';

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProd: (process.env.NODE_ENV ?? 'development') === 'production',
  port: int('PORT', 4000),
  clientOrigins: (process.env.CLIENT_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),

  mongoUri: required('MONGO_URI', 'mongodb://localhost:27017/supportvision'),

  jwtSecret: required('JWT_SECRET', 'dev_insecure_secret_change_me'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '7d',

  uploadDir,
  uploadDirAbsolute: path.resolve(process.cwd(), uploadDir),
  maxFileSizeBytes: int('MAX_FILE_SIZE_MB', 25) * 1024 * 1024,

  mediasoup: {
    announcedIp: process.env.MEDIASOUP_ANNOUNCED_IP ?? '127.0.0.1',
    listenIp: process.env.MEDIASOUP_LISTEN_IP ?? '0.0.0.0',
    minPort: int('MEDIASOUP_MIN_PORT', 40000),
    maxPort: int('MEDIASOUP_MAX_PORT', 49999),
    numWorkers: int('MEDIASOUP_NUM_WORKERS', 0), // 0 => use CPU count
  },
};

export type AppEnv = typeof env;
