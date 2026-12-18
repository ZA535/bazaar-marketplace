import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { UPLOAD_ROOT } from '../config/paths.js';
import { AppError, randomSuffix } from '../utils/helpers.js';

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    const month = new Date().toISOString().slice(0, 7); // e.g. 2026-12
    const dir = path.join(UPLOAD_ROOT, month);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename(_req, file, cb) {
    cb(null, `${Date.now()}-${randomSuffix(8)}${ALLOWED[file.mimetype]}`);
  },
});

export const uploadImages = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter(_req, file, cb) {
    if (ALLOWED[file.mimetype]) cb(null, true);
    else cb(new AppError('Only JPG, PNG, WEBP or GIF images are allowed.', 400));
  },
}).array('images', 6);

/** Converts an absolute file path under UPLOAD_ROOT to a public URL path. */
export const publicPath = (filePath) =>
  `/uploads/${path.relative(UPLOAD_ROOT, filePath).split(path.sep).join('/')}`;
