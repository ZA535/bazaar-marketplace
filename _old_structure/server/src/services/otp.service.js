import crypto from 'node:crypto';
import { env } from '../config/env.js';
import Otp from '../models/Otp.js';
import { sendSms } from './sms/index.js';
import { AppError, randomCode } from '../utils/helpers.js';

const MAX_ATTEMPTS = 5;

const hash = (code) => crypto.createHmac('sha256', env.jwtSecret).update(String(code)).digest('hex');

const MESSAGES = {
  verify: (code) => `${code} is your ${env.appName} verification code. It expires in ${env.otpExpiryMinutes} minutes.`,
  login: (code) => `${code} is your ${env.appName} login code. Do not share it with anyone.`,
  reset: (code) => `${code} is your ${env.appName} password reset code.`,
};

/**
 * Creates and sends a new OTP.
 * Returns { sent: true, devOtp? } or { sent: false, retryAfter } when asked again too soon.
 */
export async function sendOtp(phone, purpose) {
  const existing = await Otp.findOne({ phone, purpose });
  if (existing) {
    const waited = (Date.now() - existing.lastSentAt.getTime()) / 1000;
    if (waited < env.otpResendSeconds) {
      return { sent: false, retryAfter: Math.ceil(env.otpResendSeconds - waited) };
    }
  }

  const code = randomCode(6);
  await Otp.findOneAndUpdate(
    { phone, purpose },
    {
      codeHash: hash(code),
      attempts: 0,
      lastSentAt: new Date(),
      expiresAt: new Date(Date.now() + env.otpExpiryMinutes * 60 * 1000),
    },
    { upsert: true, setDefaultsOnInsert: true }
  );

  await sendSms(phone, MESSAGES[purpose](code));
  return { sent: true, ...(env.exposeDevOtp ? { devOtp: code } : {}) };
}

/** Throws if the code is wrong or expired; deletes the OTP on success. */
export async function verifyOtp(phone, purpose, code) {
  const otp = await Otp.findOne({ phone, purpose });
  if (!otp || otp.expiresAt < new Date()) {
    throw new AppError('This code has expired. Please request a new one.', 400);
  }
  if (otp.attempts >= MAX_ATTEMPTS) {
    throw new AppError('Too many wrong attempts. Please request a new code.', 429);
  }
  if (otp.codeHash !== hash(String(code || '').trim())) {
    otp.attempts += 1;
    await otp.save();
    throw new AppError('Incorrect code. Please try again.', 400);
  }
  await otp.deleteOne();
}
