import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as reviews from './review.controller.js';

const router = Router();

router.post('/reviews', protect, rateLimits.write, reviews.createReview);

export default router;
