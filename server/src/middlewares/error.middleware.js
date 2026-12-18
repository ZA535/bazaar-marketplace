import multer from 'multer';
import { env } from '../config/env.js';
import { LIMITS } from '../constants/enums.js';
import { MESSAGES } from '../constants/messages.js';

export function notFound(req, res) {
  res.status(404).json({ message: `Not found: ${req.method} ${req.path}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || MESSAGES.SERVER_ERROR;
  const extra = err.extra || {};

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join('. ');
  } else if (err.name === 'CastError') {
    status = 400;
    message = MESSAGES.invalid(err.path);
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'value';
    message = `This ${field} is already in use.`;
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `Each image must be ${LIMITS.UPLOAD_FILE_MB} MB or smaller.`
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE'
          ? `You can upload up to ${LIMITS.PRODUCT_IMAGES_MAX} images at a time.`
          : MESSAGES.invalid('upload');
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body.';
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request is too large.';
  }

  if (status >= 500) {
    console.error(err);
    if (env.isProd) message = MESSAGES.SERVER_ERROR; // never leak internals
  }

  res.status(status).json({ message, ...extra });
}
