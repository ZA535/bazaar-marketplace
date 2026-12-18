import User from '../models/User.js';
import Shop from '../models/Shop.js';
import { signToken } from '../middleware/auth.js';
import { sendOtp, verifyOtp } from '../services/otp.service.js';
import { AppError, isEmail, normalizePhone, serializeUser, str } from '../utils/helpers.js';

const PHONE_HINT = 'Enter a valid Pakistani mobile number, e.g. 03001234567.';

async function session(user) {
  const shop = await Shop.findOne({ owner: user._id }).select('name slug logo status');
  return { token: signToken(user), user: serializeUser(user, shop) };
}

function requirePhone(raw) {
  const phone = normalizePhone(raw);
  if (!phone) throw new AppError(PHONE_HINT, 400);
  return phone;
}

function checkPassword(password) {
  if (String(password || '').length < 6) throw new AppError('Password must be at least 6 characters.', 400);
}

function otpResponse(result, phone, message) {
  if (!result.sent) {
    throw new AppError(`Please wait ${result.retryAfter} seconds before requesting a new code.`, 429, {
      retryAfter: result.retryAfter,
    });
  }
  return { message, phone, ...(result.devOtp ? { devOtp: result.devOtp } : {}) };
}

// POST /api/auth/register
export async function register(req, res) {
  const name = str(req.body.name, 80);
  const email = str(req.body.email, 120).toLowerCase();
  const { password } = req.body;
  if (!name) throw new AppError('Please enter your name.', 400);
  if (!isEmail(email)) throw new AppError('Please enter a valid email address.', 400);
  const phone = requirePhone(req.body.phone);
  checkPassword(password);

  const taken = await User.findOne({ $or: [{ email }, { phone }], isPhoneVerified: true }).select('email phone');
  if (taken) {
    throw new AppError(
      taken.email === email ? 'This email is already registered. Please log in.' : 'This phone number is already registered. Please log in.',
      409
    );
  }
  // Unverified sign-ups never received a session, so they can safely be replaced.
  await User.deleteMany({ $or: [{ email }, { phone }], isPhoneVerified: false });
  await User.create({ name, email, phone, password });

  const result = await sendOtp(phone, 'verify');
  if (!result.sent) {
    // A code was sent moments ago; it is still valid.
    return res.status(201).json({ message: `We already sent a code to ${phone}. Please use it.`, phone });
  }
  res.status(201).json(otpResponse(result, phone, `We sent a 6-digit code to ${phone}.`));
}

// POST /api/auth/verify-otp   { phone, code }
export async function verifyPhone(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone });
  if (!user) throw new AppError('No account found for this number.', 404);
  await verifyOtp(phone, 'verify', req.body.code);
  user.isPhoneVerified = true;
  await user.save();
  res.json(await session(user));
}

// POST /api/auth/resend-otp   { phone, purpose }
export async function resendOtp(req, res) {
  const phone = requirePhone(req.body.phone);
  const purpose = ['verify', 'login', 'reset'].includes(req.body.purpose) ? req.body.purpose : 'verify';
  const user = await User.findOne({ phone });
  if (!user) throw new AppError('No account found for this number.', 404);
  if (purpose === 'verify' && user.isPhoneVerified) throw new AppError('This number is already verified.', 400);
  const result = await sendOtp(phone, purpose);
  res.json(otpResponse(result, phone, `A new code was sent to ${phone}.`));
}

// POST /api/auth/login   { identifier (email or phone), password }
export async function login(req, res) {
  const identifier = str(req.body.identifier, 120).toLowerCase();
  const phone = normalizePhone(identifier);
  const user = await User.findOne(phone ? { phone } : { email: identifier }).select('+password');
  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new AppError('Incorrect email/phone or password.', 401);
  }
  if (user.isBlocked) throw new AppError('Your account has been blocked. Please contact support.', 403);
  if (!user.isPhoneVerified) {
    const result = await sendOtp(user.phone, 'verify');
    return res.status(403).json({
      message: 'Please verify your phone number to continue.',
      needsVerification: true,
      phone: user.phone,
      ...(result.devOtp ? { devOtp: result.devOtp } : {}),
    });
  }
  res.json(await session(user));
}

// POST /api/auth/login-otp/request   { phone }
export async function requestLoginOtp(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone, isPhoneVerified: true });
  if (!user) throw new AppError('No verified account found for this number. Please sign up first.', 404);
  if (user.isBlocked) throw new AppError('Your account has been blocked. Please contact support.', 403);
  const result = await sendOtp(phone, 'login');
  res.json(otpResponse(result, phone, `We sent a login code to ${phone}.`));
}

// POST /api/auth/login-otp/verify   { phone, code }
export async function verifyLoginOtp(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone, isPhoneVerified: true });
  if (!user) throw new AppError('No verified account found for this number.', 404);
  if (user.isBlocked) throw new AppError('Your account has been blocked. Please contact support.', 403);
  await verifyOtp(phone, 'login', req.body.code);
  res.json(await session(user));
}

// POST /api/auth/forgot-password   { phone }
export async function forgotPassword(req, res) {
  const phone = requirePhone(req.body.phone);
  const user = await User.findOne({ phone });
  if (!user) throw new AppError('No account found for this number.', 404);
  const result = await sendOtp(phone, 'reset');
  res.json(otpResponse(result, phone, `We sent a reset code to ${phone}.`));
}

// POST /api/auth/reset-password   { phone, code, password }
export async function resetPassword(req, res) {
  const phone = requirePhone(req.body.phone);
  checkPassword(req.body.password);
  const user = await User.findOne({ phone });
  if (!user) throw new AppError('No account found for this number.', 404);
  if (user.isBlocked) throw new AppError('Your account has been blocked. Please contact support.', 403);
  await verifyOtp(phone, 'reset', req.body.code);
  user.password = req.body.password;
  user.isPhoneVerified = true; // they just proved they own the number
  await user.save();
  res.json(await session(user));
}

// GET /api/auth/me
export async function me(req, res) {
  const { user } = await session(req.user);
  res.json({ user });
}

// PUT /api/auth/me   { name, avatar, savedAddress }
export async function updateMe(req, res) {
  const { user } = req;
  if (req.body.name !== undefined) {
    const name = str(req.body.name, 80);
    if (!name) throw new AppError('Name cannot be empty.', 400);
    user.name = name;
  }
  if (req.body.avatar !== undefined) user.avatar = str(req.body.avatar, 300);
  if (req.body.savedAddress) {
    const a = req.body.savedAddress;
    user.savedAddress = {
      fullName: str(a.fullName, 80),
      phone: normalizePhone(a.phone) || str(a.phone, 20),
      address: str(a.address, 300),
      city: str(a.city, 60),
    };
  }
  await user.save();
  const { user: data } = await session(user);
  res.json({ user: data, message: 'Profile updated.' });
}

// PUT /api/auth/change-password   { currentPassword, newPassword }
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new AppError('Your current password is incorrect.', 400);
  }
  checkPassword(req.body.newPassword);
  user.password = req.body.newPassword;
  await user.save();
  res.json({ message: 'Password changed.' });
}
