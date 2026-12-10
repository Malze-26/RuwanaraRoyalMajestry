const dotenv = require('dotenv');

dotenv.config();

// Vercel always sets VERCEL_ENV; treat its production deployments as production even if NODE_ENV is missing
const nodeEnv = process.env.NODE_ENV || (process.env.VERCEL_ENV === 'production' ? 'production' : 'development');
const isProduction = nodeEnv === 'production';

const DEV_JWT_SECRET = 'dev_jwt_secret_change_in_production';
const DEV_RESET_SECRET = 'dev_reset_secret_change_in_production';
const MIN_SECRET_LENGTH = 32;

// In production, refuse to start with missing, default or short secrets:
// a guessable JWT secret would let anyone forge an admin login.
function requireSecret(name, devFallback) {
  const value = (process.env[name] || '').trim();
  if (isProduction) {
    if (!value || value === devFallback || value.length < MIN_SECRET_LENGTH) {
      throw new Error(
        `${name} must be set to a random value of at least ${MIN_SECRET_LENGTH} characters in production.`
      );
    }
    return value;
  }
  return value || devFallback;
}

const jwtSecret = requireSecret('JWT_SECRET', DEV_JWT_SECRET);
const jwtResetSecret = requireSecret('JWT_RESET_SECRET', DEV_RESET_SECRET);
if (isProduction && jwtSecret === jwtResetSecret) {
  throw new Error('JWT_SECRET and JWT_RESET_SECRET must be different values.');
}

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProduction,
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  jwtResetSecret,
  jwtResetExpiresIn: process.env.JWT_RESET_EXPIRES_IN || '15m',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'Ruwanara Royal Majestry <noreply@ruwanararoyalmajestry.com>',
  },
  // Cloudinary image hosting (admin photo uploads go straight from the browser to Cloudinary)
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    rootFolder: process.env.CLOUDINARY_FOLDER || 'ruwanara',
  },
};

module.exports = env;
