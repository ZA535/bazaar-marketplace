import { Router } from 'express';
import { adminOnly } from '../../middlewares/auth.middleware.js';
import * as banners from './banner.controller.js';

const router = Router();

// Homepage banners are read publicly through GET /api/home.
router.get('/admin/banners', adminOnly, banners.listBanners);
router.post('/admin/banners', adminOnly, banners.createBanner);
router.put('/admin/banners/:id', adminOnly, banners.updateBanner);
router.delete('/admin/banners/:id', adminOnly, banners.deleteBanner);

export default router;
