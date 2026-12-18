/**
 * Every fixed value used across the API lives here, so nothing is hard-coded in the modules.
 * Use the enum (e.g. ORDER_STATUS.SHIPPED) instead of the raw string ('shipped').
 */

export const values = (enumObject) => Object.values(enumObject);

export const ROLES = Object.freeze({
  BUYER: 'buyer',
  SELLER: 'seller',
  ADMIN: 'admin',
});

export const PRODUCT_STATUS = Object.freeze({
  PENDING: 'pending',
  ACTIVE: 'active',
  PAUSED: 'paused',
  REJECTED: 'rejected',
  REMOVED: 'removed',
});

/** Statuses that count towards the seller's free listing limit. */
export const LISTED_PRODUCT_STATUSES = Object.freeze([PRODUCT_STATUS.PENDING, PRODUCT_STATUS.ACTIVE]);

export const PRODUCT_CONDITION = Object.freeze({
  NEW: 'new',
  USED: 'used',
  REFURBISHED: 'refurbished',
});

export const FULFILLMENT_TYPE = Object.freeze({
  OWN_STOCK: 'own_stock',
  DROPSHIPPING: 'dropshipping',
});

export const PRODUCT_SORT = Object.freeze({
  NEWEST: 'newest',
  PRICE_ASC: 'price_asc',
  PRICE_DESC: 'price_desc',
  BEST_SELLING: 'best_selling',
  RATING: 'rating',
});

export const CATEGORY_STATUS = Object.freeze({
  APPROVED: 'approved',
  PENDING: 'pending',
  REJECTED: 'rejected',
});

export const SHOP_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
});

export const ORDER_STATUS = Object.freeze({
  PLACED: 'placed',
  ACCEPTED: 'accepted',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
});

/** Orders that are still moving (money not earned yet). */
export const OPEN_ORDER_STATUSES = Object.freeze([ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED, ORDER_STATUS.SHIPPED]);

/** Entries in an order's timeline: every order status plus payment events. */
export const TIMELINE_EVENT = Object.freeze({ ...ORDER_STATUS, PAYMENT: 'payment' });

export const CANCELLED_BY = Object.freeze({
  BUYER: 'buyer',
  SELLER: 'seller',
  ADMIN: 'admin',
});

export const PAYMENT_METHOD = Object.freeze({
  COD: 'cod',
  JAZZCASH: 'jazzcash',
  EASYPAISA: 'easypaisa',
  BANK: 'bank',
  CARD: 'card',
});

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: 'unpaid',
  SUBMITTED: 'submitted',
  PAID: 'paid',
});

/** Phase 1: buyers pay the seller directly. Card is shown but not available yet. */
export const PAYMENT_METHOD_OPTIONS = Object.freeze([
  { id: PAYMENT_METHOD.COD, label: 'Cash on Delivery', enabled: true },
  { id: PAYMENT_METHOD.JAZZCASH, label: 'JazzCash', enabled: true },
  { id: PAYMENT_METHOD.EASYPAISA, label: 'EasyPaisa', enabled: true },
  { id: PAYMENT_METHOD.BANK, label: 'Bank Transfer', enabled: true },
  { id: PAYMENT_METHOD.CARD, label: 'Debit / Credit Card', enabled: false, note: 'Coming soon' },
]);

/** Methods a seller can switch on for their shop. */
export const SELLER_PAYMENT_METHODS = Object.freeze(PAYMENT_METHOD_OPTIONS.filter((m) => m.enabled).map((m) => m.id));

/** Methods where the buyer sends money to a seller's account (needs account details). */
export const WALLET_METHODS = Object.freeze([PAYMENT_METHOD.JAZZCASH, PAYMENT_METHOD.EASYPAISA]);

export const paymentLabel = (id) => PAYMENT_METHOD_OPTIONS.find((m) => m.id === id)?.label || id;

export const COURIERS = Object.freeze([
  'TCS',
  'Leopards Courier',
  'M&P',
  'Trax',
  'PostEx',
  'Call Courier',
  'BlueEx',
  'Pakistan Post',
  'Self Delivery',
  'Other',
]);

export const OTP_PURPOSE = Object.freeze({
  VERIFY: 'verify',
  LOGIN: 'login',
  RESET: 'reset',
});

export const SMS_PROVIDER = Object.freeze({
  CONSOLE: 'console',
  HTTP: 'http',
});

export const SOCKET_EVENT = Object.freeze({
  MESSAGE_NEW: 'message:new',
  ORDER_NEW: 'order:new',
  ORDER_UPDATED: 'order:updated',
});

export const ORDER_ACTION = Object.freeze({
  CONFIRM: 'confirm',
  REJECT: 'reject',
});

/** Admin decision on something a seller submitted (e.g. a category request). */
export const REVIEW_ACTION = Object.freeze({
  APPROVE: 'approve',
  REJECT: 'reject',
});

export const PRODUCT_ACTION = Object.freeze({
  PAUSE: 'pause',
  ACTIVATE: 'activate',
  APPROVE: 'approve',
  REJECT: 'reject',
  REMOVE: 'remove',
});

/** Machine-readable codes sent with some errors so the client can react. */
export const ERROR_CODE = Object.freeze({
  LISTING_LIMIT: 'LISTING_LIMIT',
  NO_SHOP: 'NO_SHOP',
  NEEDS_VERIFICATION: 'NEEDS_VERIFICATION',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
});

/** Limits that keep data sane and the API hard to abuse. */
export const LIMITS = Object.freeze({
  PRODUCT_IMAGES_MAX: 6,
  PRODUCT_OPTIONS_MAX: 4,
  OPTION_VALUES_MAX: 30,
  UPLOAD_FILE_MB: 5,
  SEARCH_WORDS_MAX: 8,
  CATEGORY_REQUESTS_PENDING_MAX: 5,
  PASSWORD_MIN: 8,
  LOGIN_FAILURES_BEFORE_LOCK: 8,
  LOGIN_LOCK_MINUTES: 15,
  OTP_ATTEMPTS_MAX: 5,
  OTP_SENDS_PER_HOUR: 5,
});
