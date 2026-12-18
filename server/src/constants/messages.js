/** User-facing messages that are used in more than one place. */
export const MESSAGES = Object.freeze({
  // auth
  LOGIN_REQUIRED: 'Please log in to continue.',
  SESSION_EXPIRED: 'Your session has expired. Please log in again.',
  ACCOUNT_BLOCKED: 'Your account has been blocked. Please contact support.',
  VERIFY_PHONE_FIRST: 'Please verify your phone number first.',
  NO_ACCESS: 'You do not have access to this area.',
  BAD_CREDENTIALS: 'Incorrect email/phone or password.',
  OTP_SENT_IF_EXISTS: 'If an account exists for this number, we sent a 6-digit code.',
  OTP_EXPIRED: 'This code has expired. Please request a new one.',
  OTP_WRONG: 'Incorrect code. Please try again.',
  OTP_TOO_MANY: 'Too many wrong attempts. Please request a new code.',
  OTP_HOURLY_LIMIT: 'Too many codes requested. Please try again in an hour.',
  PASSWORD_RULE: 'Password must be at least 8 characters and include a letter and a number.',

  // validation
  PHONE_INVALID: 'Enter a valid Pakistani mobile number, e.g. 03001234567.',
  EMAIL_INVALID: 'Please enter a valid email address.',
  IMAGE_URL_INVALID: 'One of the images is not valid. Please upload it again.',
  LINK_INVALID: 'Links must start with / (a page on this site) or https://.',
  TOO_MANY_REQUESTS: 'Too many requests. Please slow down and try again shortly.',

  // shops
  CREATE_SHOP_FIRST: 'Create your shop first.',
  SHOP_SUSPENDED: 'Your shop is suspended. Please contact support.',

  // generic
  SERVER_ERROR: 'Something went wrong. Please try again.',
  notFound: (thing) => `${thing} not found.`,
  invalid: (thing) => `Invalid ${thing}.`,
});
