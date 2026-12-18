import { Router } from 'express';
import { adminOnly, sellerOnly } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as categories from './category.controller.js';

const router = Router();

// Public
router.get('/categories', categories.listCategories);

// Sellers: request a category that doesn't exist yet
router.get('/categories/requests/mine', sellerOnly, categories.myCategoryRequests);
router.post('/categories/requests', sellerOnly, rateLimits.write, categories.requestCategory);

// Admin
router.get('/admin/categories', adminOnly, categories.adminListCategories);
router.post('/admin/categories', adminOnly, categories.createCategory);
router.put('/admin/categories/:id', adminOnly, categories.updateCategory);
router.patch('/admin/categories/:id/review', adminOnly, categories.reviewCategoryRequest);
router.delete('/admin/categories/:id', adminOnly, categories.deleteCategory);

export default router;
