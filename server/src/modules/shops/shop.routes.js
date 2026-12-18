import { Router } from 'express';
import { optionalAuth, protect, sellerOnly } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as dashboard from './seller-dashboard.controller.js';
import * as shops from './shop.controller.js';

const router = Router();

// Public
router.get('/shops/:slug', optionalAuth, shops.getShop);

// Become a seller
router.post('/shops', protect, rateLimits.write, shops.createShop);

// Seller Centre
router.get('/seller/shop', sellerOnly, shops.getMyShop);
router.put('/seller/shop', sellerOnly, rateLimits.write, shops.updateMyShop);
router.get('/seller/stats', sellerOnly, dashboard.sellerStats);
router.get('/seller/earnings', sellerOnly, dashboard.sellerEarnings);

export default router;
