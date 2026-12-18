import crypto from 'node:crypto';
import { env } from '../../config/env.js';
import { LIMITS, OTP_PURPOSE } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { randomCode, safeEqual } from '../../utils/validators.js';
import Otp from './otp.model.js';
import { sendSms } from './sms/index.js';

const HOUR = 60 * 60 * 1000;

const hash = (phone, purpose, code) =>
  crypto.createHmac('sha256', env.jwtSecret).update(`${phone}:${purpose}:${code}`).digest('hex');

const MESSAGE_TEXT = {
  [OTP_PURPOSE.VERIFY]: (code) =>
    `${code} is your ${env.appName} verification code. It expires in ${env.otpExpiryMinutes} minutes.`,
  [OTP_PURPOSE.LOGIN]: (code) => `${code} is your ${env.appName} login code. Do not share it with anyone.`,
  [OTP_PURPOSE.RESET]: (code) => `${code} is your ${env.appName} password reset code. Do not share it with anyone.`,
};

/**
 * Creates and sends a new OTP.
 * Returns { sent: true, devOtp? } or { sent: false, retryAfter } when asked again too soon.
 * Throws when the hourly limit for this number is reached.
 */
export async function sendOtp(phone, purpose) {
  const existing = await Otp.findOne({ phone, purpose });
  const now = Date.now();

  let sendCount = 1;
  let windowStart = new Date(now);
  if (existing) {
    const waited = (now - existing.lastSentAt.getTime()) / 1000;
    if (waited < env.otpResendSeconds) return { sent: false, retryAfter: Math.ceil(env.otpResendSeconds - waited) };
    const inWindow = now - existing.windowStart.getTime() < HOUR;
    if (inWindow && existing.sendCount >= LIMITS.OTP_SENDS_PER_HOUR) throw AppError.tooMany(MESSAGES.OTP_HOURLY_LIMIT);
    if (inWindow) {
      sendCount = existing.sendCount + 1;
      windowStart = existing.windowStart;
    }
  }

  const code = randomCode(6);
  await Otp.findOneAndUpdate(
    { phone, purpose },
    {
      codeHash: hash(phone, purpose, code),
      attempts: 0,
      lastSentAt: new Date(now),
      sendCount,
      windowStart,
      // Keep the record for the whole hour so the cap cannot be dodged by waiting for expiry.
      expiresAt: new Date(Math.max(now + env.otpExpiryMinutes * 60 * 1000, windowStart.getTime() + HOUR)),
      codeExpiresAt: new Date(now + env.otpExpiryMinutes * 60 * 1000),
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  await sendSms(phone, MESSAGE_TEXT[purpose](code));
  return { sent: true, ...(env.exposeDevOtp ? { devOtp: code } : {}) };
}

/** Throws if the code is wrong or expired; consumes the code on success. */
export async function verifyOtp(phone, purpose, code) {
  const otp = await Otp.findOne({ phone, purpose }).lean();
  if (!otp || !otp.codeHash || otp.codeExpiresAt < new Date()) throw AppError.badRequest(MESSAGES.OTP_EXPIRED);
  if (otp.attempts >= LIMITS.OTP_ATTEMPTS_MAX) throw AppError.tooMany(MESSAGES.OTP_TOO_MANY);

  const given = typeof code === 'string' || typeof code === 'number' ? String(code).trim() : '';
  if (!/^\d{6}$/.test(given) || !safeEqual(otp.codeHash, hash(phone, purpose, given))) {
    await Otp.updateOne({ _id: otp._id }, { $inc: { attempts: 1 } });
    throw AppError.badRequest(MESSAGES.OTP_WRONG);
  }
  // Consume the code but keep the send counter for the hourly cap.
  await Otp.updateOne({ _id: otp._id }, { $set: { codeHash: '', attempts: 0 } });
}
