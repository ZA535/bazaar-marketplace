import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ERROR_CODE, ROLES, SHOP_STATUS } from '../constants/enums.js';
import { MESSAGES } from '../constants/messages.js';
import User from '../modules/users/user.model.js';
import Shop from '../modules/shops/shop.model.js';
import { AppError } from '../utils/AppError.js';

const JWT_OPTIONS = { algorithms: ['HS256'], issuer: env.appName };

/** Signs a session token. `v` lets us revoke every old token by bumping user.tokenVersion. */
export const signToken = (user) =>
  jwt.sign({ id: String(user._id), v: user.tokenVersion || 0 }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
    algorithm: 'HS256',
    issuer: env.appName,
  });

/** Verifies a token and returns the user it belongs to (throws if invalid, revoked or blocked). */
export async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, JWT_OPTIONS);
  } catch {
    throw AppError.unauthorized(MESSAGES.SESSION_EXPIRED);
  }
  const user = await User.findById(payload.id);
  if (!user || (user.tokenVersion || 0) !== payload.v) throw AppError.unauthorized(MESSAGES.SESSION_EXPIRED);
  if (user.isBlocked) throw AppError.forbidden(MESSAGES.ACCOUNT_BLOCKED);
  return user;
}

function bearer(req) {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
}

/** Requires a logged-in user with a verified phone. */
export async function protect(req, _res, next) {
  const token = bearer(req);
  if (!token) throw AppError.unauthorized(MESSAGES.LOGIN_REQUIRED);
  const user = await userFromToken(token);
  if (!user.isPhoneVerified) throw AppError.forbidden(MESSAGES.VERIFY_PHONE_FIRST);
  req.user = user;
  next();
}

/** Attaches req.user when a valid token is sent, but never blocks the request. */
export async function optionalAuth(req, _res, next) {
  const token = bearer(req);
  req.user = null;
  if (token) {
    try {
      req.user = await userFromToken(token);
    } catch {
      req.user = null;
    }
  }
  next();
}

export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw AppError.forbidden(MESSAGES.NO_ACCESS);
    next();
  };

/** Loads the seller's shop. Suspended shops can still read but not change anything. */
export async function requireShop(req, _res, next) {
  const shop = await Shop.findOne({ owner: req.user._id });
  if (!shop) throw AppError.forbidden(MESSAGES.CREATE_SHOP_FIRST, { code: ERROR_CODE.NO_SHOP });
  if (shop.status === SHOP_STATUS.SUSPENDED && req.method !== 'GET') throw AppError.forbidden(MESSAGES.SHOP_SUSPENDED);
  req.shop = shop;
  next();
}

/** Ready-made guards for routes. */
export const sellerOnly = [protect, requireRole(ROLES.SELLER, ROLES.ADMIN), requireShop];
export const adminOnly = [protect, requireRole(ROLES.ADMIN)];
