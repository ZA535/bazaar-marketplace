import { Router } from 'express';
import { adminOnly, optionalAuth, sellerOnly } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as admin from './admin-product.controller.js';
import * as catalog from './catalog.controller.js';
import * as seller from './seller-product.controller.js';

const router = Router();

// Public catalogue
router.get('/products', catalog.listProducts);
router.get('/products/:id/reviews', catalog.productReviews);
router.get('/products/:slug', optionalAuth, catalog.getProduct);

// Seller Centre
router.get('/seller/products', sellerOnly, seller.myProducts);
router.post('/seller/products', sellerOnly, rateLimits.write, seller.createProduct);
router.get('/seller/products/:id', sellerOnly, seller.myProduct);
router.put('/seller/products/:id', sellerOnly, rateLimits.write, seller.updateProduct);
router.patch('/seller/products/:id/status', sellerOnly, seller.setProductStatus);
router.delete('/seller/products/:id', sellerOnly, seller.deleteProduct);

// Admin
router.get('/admin/products', adminOnly, admin.listProducts);
router.patch('/admin/products/:id/status', adminOnly, admin.moderateProduct);
router.patch('/admin/products/:id/feature', adminOnly, admin.featureProduct);

export default router;
