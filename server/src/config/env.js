import dotenv from 'dotenv';
import { SMS_PROVIDER } from '../constants/enums.js';

// override: server/.env wins over a MONGO_URI (etc.) exported in your shell for another project.
dotenv.config({ quiet: true, override: true });

const bool = (value, fallback) => (value === undefined ? fallback : value === 'true');
const DEV_JWT_SECRET = 'dev_only_secret_change_me';
const DEV_ADMIN_PASSWORD = 'Admin@12345';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  appName: process.env.APP_NAME || 'Bazaar',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bazaar',
  jwtSecret: process.env.JWT_SECRET || DEV_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  trustProxy: Number(process.env.TRUST_PROXY ?? 1),
  // Set true only if your marketplace database name does not contain "bazaar" or "marketplace".
  allowAnyDb: bool(process.env.ALLOW_ANY_DB ?? process.env.SEED_ALLOW_ANY_DB, false),

  // Phase 1 business rules
  freeListingLimit: Number(process.env.FREE_LISTING_LIMIT) || 20,
  requireProductApproval: bool(process.env.REQUIRE_PRODUCT_APPROVAL, true),

  // OTP / SMS
  smsProvider: process.env.SMS_PROVIDER || SMS_PROVIDER.CONSOLE,
  otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES) || 5,
  otpResendSeconds: Number(process.env.OTP_RESEND_SECONDS) || 60,
  smsApiUrl: process.env.SMS_API_URL || '',
  smsApiMethod: (process.env.SMS_API_METHOD || 'GET').toUpperCase(),
  smsApiBody: process.env.SMS_API_BODY || '',
  smsApiHeaders: process.env.SMS_API_HEADERS || '',

  // First admin (created on first start if no admin exists)
  adminName: process.env.ADMIN_NAME || 'Site Admin',
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@bazaar.pk').toLowerCase(),
  adminPhone: process.env.ADMIN_PHONE || '03000000000',
  adminPassword: process.env.ADMIN_PASSWORD || DEV_ADMIN_PASSWORD,
};

env.isProd = env.nodeEnv === 'production';
// Show the OTP in API responses only while developing with the console provider.
env.exposeDevOtp = !env.isProd && env.smsProvider === SMS_PROVIDER.CONSOLE;

// Refuse to start production with unsafe defaults.
if (env.isProd) {
  if (env.jwtSecret === DEV_JWT_SECRET || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random string of at least 32 characters in production.');
  }
  if (env.adminPassword === DEV_ADMIN_PASSWORD) {
    throw new Error('ADMIN_PASSWORD must be changed from the default in production.');
  }
  if (env.smsProvider === SMS_PROVIDER.CONSOLE) {
    console.warn('⚠️  SMS_PROVIDER=console in production: OTP codes will only be printed in the server log.');
  }
}
