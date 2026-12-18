import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const bool = (value, fallback) => (value === undefined ? fallback : value === 'true');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  appName: process.env.APP_NAME || 'Bazaar',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/bazaar',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  // Phase 1 business rules
  freeListingLimit: Number(process.env.FREE_LISTING_LIMIT) || 20,
  requireProductApproval: bool(process.env.REQUIRE_PRODUCT_APPROVAL, true),

  // OTP / SMS
  smsProvider: process.env.SMS_PROVIDER || 'console',
  otpExpiryMinutes: Number(process.env.OTP_EXPIRY_MINUTES) || 5,
  otpResendSeconds: Number(process.env.OTP_RESEND_SECONDS) || 60,
  smsApiUrl: process.env.SMS_API_URL || '',
  smsApiMethod: (process.env.SMS_API_METHOD || 'GET').toUpperCase(),
  smsApiBody: process.env.SMS_API_BODY || '',
  smsApiHeaders: process.env.SMS_API_HEADERS || '',

  // Bootstrap admin (created on first start if no admin exists)
  adminName: process.env.ADMIN_NAME || 'Site Admin',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@bazaar.pk',
  adminPhone: process.env.ADMIN_PHONE || '03000000000',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@12345',
};

env.isProd = env.nodeEnv === 'production';
// Show the OTP in API responses only while developing with the console provider.
env.exposeDevOtp = !env.isProd && env.smsProvider === 'console';

if (env.isProd && env.jwtSecret === 'dev_only_secret_change_me') {
  throw new Error('JWT_SECRET must be set in production');
}
