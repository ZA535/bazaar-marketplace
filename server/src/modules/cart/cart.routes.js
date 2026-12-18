import { Router } from 'express';
import { protect } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as cart from './cart.controller.js';

const router = Router();

router.get('/cart', protect, cart.getCart);
router.post('/cart', protect, rateLimits.write, cart.addToCart);
router.delete('/cart', protect, cart.clearCart);
router.patch('/cart/:itemId', protect, cart.updateCartItem);
router.delete('/cart/:itemId', protect, cart.removeCartItem);

router.get('/wishlist', protect, cart.getWishlist);
router.post('/wishlist/:productId', protect, rateLimits.write, cart.toggleWishlist);

export default router;
