import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Shop from '../models/Shop.js';
import { AppError } from '../utils/helpers.js';

export const signToken = (user) =>
  jwt.sign({ id: String(user._id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError('Your session has expired. Please log in again.', 401);
  }
  const user = await User.findById(payload.id);
  if (!user) throw new AppError('Account not found. Please log in again.', 401);
  if (user.isBlocked) throw new AppError('Your account has been blocked. Please contact support.', 403);
  return user;
}

export async function protect(req, _res, next) {
  const user = await userFromRequest(req);
  if (!user) throw new AppError('Please log in to continue.', 401);
  if (!user.isPhoneVerified) throw new AppError('Please verify your phone number first.', 403);
  req.user = user;
  next();
}

/** Attaches req.user when a valid token is sent, but never blocks the request. */
export async function optionalAuth(req, _res, next) {
  try {
    req.user = await userFromRequest(req);
  } catch {
    req.user = null;
  }
  next();
}

export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError('You do not have access to this area.', 403);
    }
    next();
  };

/** Loads the seller's shop. Suspended shops can still read but not change anything. */
export async function requireShop(req, _res, next) {
  const shop = await Shop.findOne({ owner: req.user._id });
  if (!shop) throw new AppError('Create your shop first.', 403, { code: 'NO_SHOP' });
  if (shop.status === 'suspended' && req.method !== 'GET') {
    throw new AppError('Your shop is suspended. Please contact support.', 403);
  }
  req.shop = shop;
  next();
}
