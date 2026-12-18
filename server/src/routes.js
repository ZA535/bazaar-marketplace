import { Router } from 'express';
import adminRoutes from './modules/admin/admin.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import bannerRoutes from './modules/banners/banner.routes.js';
import cartRoutes from './modules/cart/cart.routes.js';
import categoryRoutes from './modules/categories/category.routes.js';
import chatRoutes from './modules/chat/chat.routes.js';
import homeRoutes from './modules/home/home.routes.js';
import orderRoutes from './modules/orders/order.routes.js';
import productRoutes from './modules/products/product.routes.js';
import reviewRoutes from './modules/reviews/review.routes.js';
import shopRoutes from './modules/shops/shop.routes.js';
import uploadRoutes from './modules/uploads/upload.routes.js';

/**
 * Every feature module owns its own endpoints (public, seller and admin).
 * They are all mounted under /api in app.js.
 */
const router = Router();

[
  homeRoutes,
  authRoutes,
  categoryRoutes,
  productRoutes,
  shopRoutes,
  cartRoutes,
  orderRoutes,
  reviewRoutes,
  chatRoutes,
  uploadRoutes,
  bannerRoutes,
  adminRoutes,
].forEach((moduleRoutes) => router.use(moduleRoutes));

export default router;
