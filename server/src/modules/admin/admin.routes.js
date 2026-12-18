import { Router } from 'express';
import { adminOnly } from '../../middlewares/auth.middleware.js';
import * as admin from './admin.controller.js';

// Product approvals, categories and banners live in their own modules (products, categories, banners).
const router = Router();

router.get('/admin/stats', adminOnly, admin.stats);
router.get('/admin/users', adminOnly, admin.listUsers);
router.patch('/admin/users/:id', adminOnly, admin.updateUser);
router.get('/admin/shops', adminOnly, admin.listShops);
router.patch('/admin/shops/:id', adminOnly, admin.updateShop);
router.get('/admin/orders', adminOnly, admin.listOrders);

export default router;
