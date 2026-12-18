import { ERROR_CODE, OTP_PURPOSE, values } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { checkPassword, requirePhone } from '../../utils/validators.js';
import User from '../users/user.model.js';
import { buildSession, checkCredentials } from './auth.service.js';
import { readLogin, readProfile, readRegister } from './auth.validation.js';
import { sendOtp, verifyOtp } from './otp.service.js';

const withDevOtp = (result) => (result.devOtp ? { devOtp: result.devOtp } : {});

function ensureSent(result) {
  if (!result.sent) {
    throw AppError.tooMany(`Please wait ${result.retryAfter} seconds before requesting a new code.`, {
      retryAfter: result.retryAfter,
    });
  }
}

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, phone, password } = readRegister(req.body);

  const taken = await User.findOne({ $or: [{ email }, { phone }], isPhoneVerified: true }).select('email phone');
  if (taken) {
    throw AppError.conflict(
      taken.email === email
        ? 'This email is already registered. Please log in.'
        : 'This phone number is already registered. Please log in.'
    );
  }
  // Unverified sign-ups never received a session, so they can safely be replaced.
  await User.deleteMany({ $or: [{ email }, { phone }], isPhoneVerified: false });
  await User.create({ name, email, phone, password });

  const result = await sendOtp(phone, OTP_PURPOSE.VERIFY);
  const message = result.sent
    ? `We sent a 6-digit code to ${phone}.`
    : `We already sent a code to ${phone}. Please use it.`;
  res.status(201).json({ message, phone, ...withDevOtp(result) });
}

// POST /api/auth/verify-otp   { phone, code }
export async function verifyPhone(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone });
  if (!user) throw AppError.badRequest(MESSAGES.OTP_EXPIRED);
  await verifyOtp(phone, OTP_PURPOSE.VERIFY, req.body.code);
  user.isPhoneVerified = true;
  await user.save();
  res.json(await buildSession(user));
}

// POST /api/auth/resend-otp   { phone, purpose }
export async function resendOtp(req, res) {
  const phone = requirePhone(req.body.phone);
  const purpose = values(OTP_PURPOSE).includes(req.body.purpose) ? req.body.purpose : OTP_PURPOSE.VERIFY;
  const user = await User.findOne({ phone });
  // Only send when it makes sense, but answer the same way so numbers can't be probed.
  const shouldSend =
    user &&
    !user.isBlocked &&
    (purpose === OTP_PURPOSE.VERIFY ? !user.isPhoneVerified : user.isPhoneVerified || purpose === OTP_PURPOSE.RESET);
  let extra = {};
  if (shouldSend) {
    const result = await sendOtp(phone, purpose);
    ensureSent(result);
    extra = withDevOtp(result);
  }
  res.json({ message: MESSAGES.OTP_SENT_IF_EXISTS, phone, ...extra });
}

// POST /api/auth/login   { identifier (email or phone), password }
export async function login(req, res) {
  const { filter, password } = readLogin(req.body);
  const user = await checkCredentials(filter, password, MESSAGES.BAD_CREDENTIALS);
  if (user.isBlocked) throw AppError.forbidden(MESSAGES.ACCOUNT_BLOCKED);
  if (!user.isPhoneVerified) {
    const result = await sendOtp(user.phone, OTP_PURPOSE.VERIFY);
    return res.status(403).json({
      message: 'Please verify your phone number to continue.',
      code: ERROR_CODE.NEEDS_VERIFICATION,
      needsVerification: true,
      phone: user.phone,
      ...withDevOtp(result),
    });
  }
  res.json(await buildSession(user));
}

// POST /api/auth/login-otp/request   { phone }
export async function requestLoginOtp(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone, isPhoneVerified: true, isBlocked: false });
  let extra = {};
  if (user) {
    const result = await sendOtp(phone, OTP_PURPOSE.LOGIN);
    ensureSent(result);
    extra = withDevOtp(result);
  }
  res.json({ message: MESSAGES.OTP_SENT_IF_EXISTS, phone, ...extra });
}

// POST /api/auth/login-otp/verify   { phone, code }
export async function verifyLoginOtp(req, res) {
  const phone = requirePhone(req.body.phone);
  await verifyOtp(phone, OTP_PURPOSE.LOGIN, req.body.code);
  const user = await User.findOne({ phone, isPhoneVerified: true });
  if (!user) throw AppError.badRequest(MESSAGES.OTP_EXPIRED);
  if (user.isBlocked) throw AppError.forbidden(MESSAGES.ACCOUNT_BLOCKED);
  res.json(await buildSession(user));
}

// POST /api/auth/forgot-password   { phone }
export async function forgotPassword(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone, isBlocked: false });
  let extra = {};
  if (user) {
    const result = await sendOtp(phone, OTP_PURPOSE.RESET);
    ensureSent(result);
    extra = withDevOtp(result);
  }
  res.json({ message: MESSAGES.OTP_SENT_IF_EXISTS, phone, ...extra });
}

// POST /api/auth/reset-password   { phone, code, password }
export async function resetPassword(req, res) {
  const phone = requirePhone(req.body.phone);
  const password = checkPassword(req.body.password);
  await verifyOtp(phone, OTP_PURPOSE.RESET, req.body.code);
  const user = await User.findOne({ phone });
  if (!user) throw AppError.badRequest(MESSAGES.OTP_EXPIRED);
  if (user.isBlocked) throw AppError.forbidden(MESSAGES.ACCOUNT_BLOCKED);
  user.password = password; // also signs out every other device
  user.isPhoneVerified = true; // they just proved they own the number
  user.failedLoginCount = 0;
  user.lockUntil = null;
  await user.save();
  res.json(await buildSession(user));
}

// GET /api/auth/me
export async function me(req, res) {
  const { user } = await buildSession(req.user);
  res.json({ user });
}

// PUT /api/auth/me   { name, avatar, savedAddress }
export async function updateMe(req, res) {
  Object.assign(req.user, readProfile(req.body));
  await req.user.save();
  const { user } = await buildSession(req.user);
  res.json({ user, message: 'Profile updated.' });
}

// PUT /api/auth/change-password   { currentPassword, newPassword }
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword)))
    throw AppError.badRequest('Your current password is incorrect.');
  user.password = checkPassword(req.body.newPassword); // signs out other devices
  await user.save();
  const session = await buildSession(user);
  res.json({ ...session, message: 'Password changed. Other devices were signed out.' });
}

// POST /api/auth/logout-all   (sign out on every device)
export async function logoutAll(req, res) {
  await User.updateOne({ _id: req.user._id }, { $inc: { tokenVersion: 1 } });
  res.json({ message: 'Signed out on all devices.' });
}
