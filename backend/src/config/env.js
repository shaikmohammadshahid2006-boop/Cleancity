const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'https://cleancity-frontend-vert.vercel.app',
];

const parseAllowedOrigins = (raw) => {
  const configured = (raw || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  return Array.from(new Set([...DEFAULT_ALLOWED_ORIGINS, ...configured]));
};

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  adminEmail: (process.env.ADMIN_EMAIL || 'shaikmohammadshahid2006@gmail.com').toLowerCase().trim(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  workerAccessPassword: process.env.WORKER_ACCESS_PASSWORD || '',
  clientUrls: parseAllowedOrigins(process.env.CLIENT_URL),
  storageDriver: process.env.STORAGE_DRIVER || 'local',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
  delayedTaskHours: Number(process.env.DELAYED_TASK_HOURS) || 48,
};

function validateRequiredEnv() {
  const missing = [];
  if (!env.jwtSecret) missing.push('JWT_SECRET');
  if (env.nodeEnv !== 'test' && !env.mongoUri) missing.push('MONGODB_URI');
  if (!env.workerAccessPassword) missing.push('WORKER_ACCESS_PASSWORD');
  if (env.nodeEnv !== 'test' && !env.adminPassword) missing.push('ADMIN_PASSWORD');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

module.exports = { env, validateRequiredEnv };
