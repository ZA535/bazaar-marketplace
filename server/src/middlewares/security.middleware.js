import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { MESSAGES } from '../constants/messages.js';

/* --------------------------- Security headers --------------------------- */

export const securityHeaders = helmet({
  crossOriginResourcePolicy: { policy: 'same-site' },
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      'default-src': ["'self'"],
      'script-src': ["'self'"],
      // MUI/Emotion injects <style> tags at runtime.
      'style-src': ["'self'", "'unsafe-inline'"],
      'img-src': ["'self'", 'data:', 'blob:', 'https:'],
      'font-src': ["'self'", 'data:'],
      'connect-src': ["'self'", 'ws:', 'wss:'],
      'object-src': ["'none'"],
      'frame-ancestors': ["'none'"],
      'base-uri': ["'self'"],
      'form-action': ["'self'"],
    },
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
});

/** Extra headers for uploaded files: never run anything, only show images. */
export function uploadHeaders(_req, res, next) {
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
}

/* --------------------------- Input sanitising --------------------------- */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** Removes keys starting with "$" or containing "." (NoSQL operator injection) and prototype-pollution keys. */
function clean(value, depth = 0) {
  if (depth > 10) return undefined; // absurdly deep payloads are dropped
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.') || FORBIDDEN_KEYS.has(key)) delete value[key];
      else value[key] = clean(value[key], depth + 1);
    }
  }
  return value;
}

export function sanitizeInput(req, _res, next) {
  if (req.body) clean(req.body);
  if (req.params) clean(req.params);
  next();
}

/* --------------------------- Rate limiting --------------------------- */

const limiter = (windowMinutes, limit, message = MESSAGES.TOO_MANY_REQUESTS) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message },
    // Tests and local seed scripts can switch limits off.
    skip: () => process.env.DISABLE_RATE_LIMIT === 'true' && !env.isProd,
  });

export const rateLimits = {
  api: limiter(15, 1500),
  auth: limiter(15, 30, 'Too many attempts. Please wait a few minutes and try again.'),
  otp: limiter(15, 10, 'Too many code requests. Please wait a few minutes.'),
  upload: limiter(15, 60),
  checkout: limiter(15, 30),
  chat: limiter(1, 40),
  write: limiter(15, 200),
};
