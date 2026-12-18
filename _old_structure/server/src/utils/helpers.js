import crypto from 'node:crypto';
import mongoose from 'mongoose';
import slugifyLib from 'slugify';

export class AppError extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

/** Normalise Pakistani mobile numbers to 03XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(input) {
  if (!input) return null;
  let digits = String(input).replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = digits.slice(4);
  else if (digits.startsWith('92')) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith('3')) digits = `0${digits}`;
  return /^03\d{9}$/.test(digits) ? digits : null;
}

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value || ''));

export const isId = (value) => mongoose.isValidObjectId(value) && String(value).length === 24;

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const randomCode = (length = 6) =>
  Array.from({ length }, () => crypto.randomInt(0, 10)).join('');

export const randomSuffix = (length = 6) =>
  crypto.randomBytes(8).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, length).toLowerCase();

export const slugify = (text) => slugifyLib(String(text || ''), { lower: true, strict: true, trim: true }).slice(0, 80);

export function paginate(query, defaultLimit = 24, maxLimit = 60) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

export const pageMeta = (total, page, limit) => ({ total, page, pages: Math.max(1, Math.ceil(total / limit)) });

/** Read a trimmed string from user input. */
export const str = (value, max = 500) => (value === undefined || value === null ? '' : String(value).trim().slice(0, max));

/** Read a non-negative number or return null when empty. */
export function num(value) {
  if (value === undefined || value === null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

export function serializeUser(user, shop = null) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    avatar: user.avatar || '',
    isPhoneVerified: user.isPhoneVerified,
    savedAddress: user.savedAddress || null,
    cartCount: (user.cart || []).reduce((sum, item) => sum + item.quantity, 0),
    wishlist: (user.wishlist || []).map(String),
    shop: shop ? { _id: shop._id, name: shop.name, slug: shop.slug, logo: shop.logo, status: shop.status } : null,
    createdAt: user.createdAt,
  };
}
