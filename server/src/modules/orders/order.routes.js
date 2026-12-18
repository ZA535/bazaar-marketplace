import { Router } from 'express';
import { protect, sellerOnly } from '../../middlewares/auth.middleware.js';
import { rateLimits } from '../../middlewares/security.middleware.js';
import * as buyer from './buyer-order.controller.js';
import * as seller from './seller-order.controller.js';

const router = Router();

// Buyer
router.post('/orders/checkout', protect, rateLimits.checkout, buyer.checkout);
router.get('/orders', protect, buyer.myOrders);
router.get('/orders/:id', protect, buyer.getOrder);
router.patch('/orders/:id/cancel', protect, buyer.buyerCancel);
router.patch('/orders/:id/payment', protect, rateLimits.write, buyer.submitPayment);
router.patch('/orders/:id/received', protect, buyer.buyerReceived);

// Seller
router.get('/seller/orders', sellerOnly, seller.sellerOrders);
router.patch('/seller/orders/:id/accept', sellerOnly, seller.sellerAccept);
router.patch('/seller/orders/:id/ship', sellerOnly, seller.sellerShip);
router.patch('/seller/orders/:id/deliver', sellerOnly, seller.sellerDeliver);
router.patch('/seller/orders/:id/cancel', sellerOnly, seller.sellerCancel);
router.patch('/seller/orders/:id/payment', sellerOnly, seller.sellerPayment);

export default router;
