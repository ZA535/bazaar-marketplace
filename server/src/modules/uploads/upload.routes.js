import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import { publicPath, uploadImages } from '../../middlewares/upload.middleware.js';
import { AppError } from '../../utils/AppError.js';

const router = Router();

// POST /api/uploads  (multipart, field "images", up to 6 real images, 5 MB each)
router.post('/uploads', protect, rateLimits.upload, uploadImages, (req, res) => {
  if (!req.files?.length) throw AppError.badRequest('Please choose at least one image.');
  res.status(201).json({ urls: req.files.map((f) => publicPath(f.path)) });
});

export default router;
