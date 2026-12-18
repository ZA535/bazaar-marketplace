import { Router } from 'express';
import authRoutes from './auth.routes.js';
import * as catalog from '../controllers/catalog.controller.js';
import * as cart from '../controllers/cart.controller.js';
import * as orders from '../controllers/order.controller.js';
import * as reviews from '../controllers/review.controller.js';
import * as chat from '../controllers/chat.controller.js';
import * as shop from '../controllers/shop.controller.js';
import * as sellerProducts from '../controllers/sellerProduct.controller.js';
import * as admin from '../controllers/admin.controller.js';
import { optionalAuth, protect, requireRole, requireShop } from '../middleware/auth.js';
import { publicPath, uploadImages } from '../middleware/upload.js';
import { AppError } from '../utils/helpers.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));
router.use('/auth', authRoutes);

// ---------- Public catalogue ----------
router.get('/home', catalog.home);
router.get('/meta', catalog.meta);
router.get('/categories', catalog.listCategories);
router.get('/products', catalog.listProducts);
router.get('/products/:id/reviews', catalog.productReviews);
router.get('/products/:slug', optionalAuth, catalog.getProduct);
router.get('/shops/:slug', optionalAuth, catalog.getShop);

// ---------- Image uploads (any logged-in user) ----------
router.post('/uploads', protect, uploadImages, (req, res) => {
  if (!req.files?.length) throw new AppError('Please choose at least one image.', 400);
  res.status(201).json({ urls: req.files.map((f) => publicPath(f.path)) });
});

// ---------- Buyer ----------
router.get('/cart', protect, cart.getCart);
router.post('/cart', protect, cart.addToCart);
router.delete('/cart', protect, cart.clearCart);
router.patch('/cart/:itemId', protect, cart.updateCartItem);
router.delete('/cart/:itemId', protect, cart.removeCartItem);

router.get('/wishlist', protect, cart.getWishlist);
router.post('/wishlist/:productId', protect, cart.toggleWishlist);

router.post('/orders/checkout', protect, orders.checkout);
router.get('/orders', protect, orders.myOrders);
router.get('/orders/:id', protect, orders.getOrder);
router.patch('/orders/:id/cancel', protect, orders.buyerCancel);
router.patch('/orders/:id/payment', protect, orders.submitPayment);
router.patch('/orders/:id/received', protect, orders.buyerReceived);

router.post('/reviews', protect, reviews.createReview);

// ---------- Chat ----------
router.get('/chat/conversations', protect, chat.listConversations);
router.post('/chat/conversations', protect, chat.startConversation);
router.get('/chat/unread-count', protect, chat.unreadCount);
router.get('/chat/conversations/:id/messages', protect, chat.getMessages);
router.post('/chat/conversations/:id/messages', protect, chat.sendMessage);
router.post('/chat/conversations/:id/read', protect, chat.markRead);

// ---------- Seller ----------
router.post('/shops', protect, shop.createShop);

const seller = Router();
seller.use(protect, requireRole('seller', 'admin'), requireShop);
seller.get('/shop', shop.getMyShop);
seller.put('/shop', shop.updateMyShop);
seller.get('/stats', shop.sellerStats);
seller.get('/earnings', shop.sellerEarnings);

seller.get('/products', sellerProducts.myProducts);
seller.post('/products', sellerProducts.createProduct);
seller.get('/products/:id', sellerProducts.myProduct);
seller.put('/products/:id', sellerProducts.updateProduct);
seller.patch('/products/:id/status', sellerProducts.setProductStatus);
seller.delete('/products/:id', sellerProducts.deleteProduct);

seller.get('/orders', orders.sellerOrders);
seller.patch('/orders/:id/accept', orders.sellerAccept);
seller.patch('/orders/:id/ship', orders.sellerShip);
seller.patch('/orders/:id/deliver', orders.sellerDeliver);
seller.patch('/orders/:id/cancel', orders.sellerCancel);
seller.patch('/orders/:id/payment', orders.sellerPayment);
router.use('/seller', seller);

// ---------- Admin ----------
const adm = Router();
adm.use(protect, requireRole('admin'));
adm.get('/stats', admin.stats);
adm.get('/users', admin.listUsers);
adm.patch('/users/:id', admin.updateUser);
adm.get('/products', admin.listProducts);
adm.patch('/products/:id/status', admin.moderateProduct);
adm.patch('/products/:id/feature', admin.featureProduct);
adm.get('/shops', admin.listShops);
adm.patch('/shops/:id', admin.updateShop);
adm.get('/orders', orders.adminOrders);
adm.get('/categories', admin.listAllCategories);
adm.post('/categories', admin.createCategory);
adm.put('/categories/:id', admin.updateCategory);
adm.delete('/categories/:id', admin.deleteCategory);
adm.get('/banners', admin.listBanners);
adm.post('/banners', admin.createBanner);
adm.put('/banners/:id', admin.updateBanner);
adm.delete('/banners/:id', admin.deleteBanner);
router.use('/admin', adm);

export default router;
