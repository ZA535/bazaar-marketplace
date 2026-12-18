import crypto from 'node:crypto';
import mongoose from 'mongoose';
import slugifyLib from 'slugify';
import { MESSAGES } from '../constants/messages.js';
import { AppError } from './AppError.js';

/** Normalise Pakistani mobile numbers to 03XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(input) {
  if (!input || typeof input !== 'string') return null;
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('0092')) digits = digits.slice(4);
  else if (digits.startsWith('92')) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith('3')) digits = `0${digits}`;
  return /^03\d{9}$/.test(digits) ? digits : null;
}

export const isEmail = (value) =>
  typeof value === 'string' && value.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

/** True only for a real 24-character ObjectId string. */
export const isId = (value) => typeof value === 'string' && value.length === 24 && mongoose.isValidObjectId(value);

export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Read a trimmed string from user input (non-strings become ''). */
export const str = (value, max = 500) =>
  typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, max) : '';

/** Read a number, or null when empty. NaN when not a number. */
export function num(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'number' && typeof value !== 'string') return Number.NaN;
  const n = Number(value);
  return Number.isFinite(n) ? n : Number.NaN;
}

export const bool = (value) => value === true || value === 'true';

/** Only one value is accepted from a list of allowed values; otherwise the fallback. */
export const oneOf = (value, allowed, fallback = undefined) => (allowed.includes(value) ? value : fallback);

export function requirePhone(raw) {
  const phone = normalizePhone(raw);
  if (!phone) throw AppError.badRequest(MESSAGES.PHONE_INVALID);
  return phone;
}

/** At least 8 characters with a letter and a number. */
export function checkPassword(password) {
  if (
    typeof password !== 'string' ||
    password.length < 8 ||
    password.length > 128 ||
    !/[a-z]/i.test(password) ||
    !/\d/.test(password)
  ) {
    throw AppError.badRequest(MESSAGES.PASSWORD_RULE);
  }
  return password;
}

/**
 * Images must be our own uploads (/uploads/...) or a plain https URL.
 * Blocks javascript:, data:, quotes and brackets that could break out of HTML/CSS.
 */
export function isSafeImageUrl(url) {
  if (typeof url !== 'string' || url.length > 300) return false;
  if (url.startsWith('/uploads/')) return /^\/uploads\/[\w\-/.]+$/.test(url) && !url.includes('..');
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !/["'()<>\s\\]/.test(url);
  } catch {
    return false;
  }
}

/** An optional image field: '' is allowed, anything else must be safe. */
export function optionalImage(value) {
  const url = str(value, 300);
  if (url && !isSafeImageUrl(url)) throw AppError.badRequest(MESSAGES.IMAGE_URL_INVALID);
  return url;
}

/** Links shown on the site: internal paths (/search?...) or https URLs. */
export function safeLink(value) {
  const link = str(value, 300);
  if (!link) return '';
  const internal = link.startsWith('/') && !link.startsWith('//') && !/["'<>\s\\]/.test(link);
  let external = false;
  try {
    external = new URL(link).protocol === 'https:';
  } catch {
    external = false;
  }
  if (!internal && !external) throw AppError.badRequest(MESSAGES.LINK_INVALID);
  return link;
}

export const randomCode = (length = 6) => Array.from({ length }, () => crypto.randomInt(0, 10)).join('');

export const randomSuffix = (length = 6) =>
  crypto
    .randomBytes(8)
    .toString('base64url')
    .replace(/[^a-zA-Z0-9]/g, '')
    .slice(0, length)
    .toLowerCase();

export const slugify = (text) => slugifyLib(String(text || ''), { lower: true, strict: true, trim: true }).slice(0, 80);

/** Constant-time string comparison (avoids timing attacks on secrets/codes). */
export function safeEqual(a, b) {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
