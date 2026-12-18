import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { UPLOAD_ROOT } from '../config/paths.js';
import { LIMITS } from '../constants/enums.js';
import { AppError } from '../utils/AppError.js';
import { randomSuffix } from '../utils/validators.js';

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    const dir = path.join(UPLOAD_ROOT, new Date().toISOString().slice(0, 7)); // e.g. uploads/2026-12
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    // Never trust the original file name.
    cb(null, `${Date.now()}-${randomSuffix(10)}${ALLOWED[file.mimetype]}`);
  },
});

const multerImages = multer({
  storage,
  limits: { fileSize: LIMITS.UPLOAD_FILE_MB * 1024 * 1024, files: LIMITS.PRODUCT_IMAGES_MAX, fields: 5, parts: 12 },
  fileFilter(_req, file, cb) {
    if (ALLOWED[file.mimetype]) cb(null, true);
    else cb(AppError.badRequest('Only JPG, PNG, WEBP or GIF images are allowed.'));
  },
}).array('images', LIMITS.PRODUCT_IMAGES_MAX);

/** Checks the first bytes of the file, so a renamed script cannot pass as an image. */
function looksLikeImage(filePath, mimetype) {
  const fd = fs.openSync(filePath, 'r');
  const b = Buffer.alloc(12);
  fs.readSync(fd, b, 0, 12, 0);
  fs.closeSync(fd);
  switch (mimetype) {
    case 'image/jpeg':
      return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/png':
      return b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'image/gif':
      return b.subarray(0, 4).toString('ascii') === 'GIF8';
    case 'image/webp':
      return b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP';
    default:
      return false;
  }
}

/** Multer upload + content check. Bad files are deleted and the request is rejected. */
export function uploadImages(req, res, next) {
  multerImages(req, res, (err) => {
    if (err) return next(err);
    const files = req.files || [];
    const bad = files.find((f) => !looksLikeImage(f.path, f.mimetype));
    if (bad) {
      files.forEach((f) => fs.rm(f.path, { force: true }, () => {}));
      return next(AppError.badRequest(`${bad.originalname || 'A file'} is not a real image.`));
    }
    next();
  });
}

/** Converts an absolute file path under UPLOAD_ROOT to its public URL. */
export const publicPath = (filePath) => `/uploads/${path.relative(UPLOAD_ROOT, filePath).split(path.sep).join('/')}`;
