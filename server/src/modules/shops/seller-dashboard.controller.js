import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import {
  LISTED_PRODUCT_STATUSES,
  OPEN_ORDER_STATUSES,
  ORDER_STATUS,
  PAYMENT_STATUS,
  PRODUCT_STATUS,
} from '../../constants/enums.js';
import { countsToMap } from '../../utils/pagination.js';
import Order from '../orders/order.model.js';
import Product from '../products/product.model.js';

// GET /api/seller/stats
export async function sellerStats(req, res) {
  const shopId = req.shop._id;
  const [productGroups, orderGroups, money, recentOrders, lowStock] = await Promise.all([
    Product.aggregate([{ $match: { shop: shopId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { shop: shopId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { shop: shopId, status: { $ne: ORDER_STATUS.CANCELLED } } },
      {
        $group: {
          _id: null,
          earned: { $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.DELIVERED] }, '$total', 0] } },
          pending: { $sum: { $cond: [{ $ne: ['$status', ORDER_STATUS.DELIVERED] }, '$total', 0] } },
        },
      },
    ]),
    Order.find({ shop: shopId }).sort('-createdAt').limit(5).populate('buyer', 'name').lean(),
    Product.find({ shop: shopId, status: PRODUCT_STATUS.ACTIVE, stock: { $lte: 3 } })
      .sort('stock')
      .limit(5)
      .select('title slug stock images')
      .lean(),
  ]);
  const products = countsToMap(productGroups);
  res.json({
    products,
    orders: countsToMap(orderGroups),
    listing: { used: LISTED_PRODUCT_STATUSES.reduce((s, k) => s + (products[k] || 0), 0), limit: env.freeListingLimit },
    earnings: { earned: money[0]?.earned || 0, pending: money[0]?.pending || 0 },
    recentOrders,
    lowStock,
  });
}

// GET /api/seller/earnings
export async function sellerEarnings(req, res) {
  const shopId = new mongoose.Types.ObjectId(String(req.shop._id));
  const since = new Date();
  since.setMonth(since.getMonth() - 5, 1);
  since.setHours(0, 0, 0, 0);
  const isDelivered = { $eq: ['$status', ORDER_STATUS.DELIVERED] };

  const [totals, monthly, byMethod, recent] = await Promise.all([
    Order.aggregate([
      { $match: { shop: shopId } },
      {
        $group: {
          _id: null,
          earned: { $sum: { $cond: [isDelivered, '$total', 0] } },
          received: { $sum: { $cond: [{ $eq: ['$payment.status', PAYMENT_STATUS.PAID] }, '$total', 0] } },
          pending: { $sum: { $cond: [{ $in: ['$status', OPEN_ORDER_STATUSES] }, '$total', 0] } },
          awaitingPayment: {
            $sum: { $cond: [{ $and: [isDelivered, { $ne: ['$payment.status', PAYMENT_STATUS.PAID] }] }, '$total', 0] },
          },
          deliveredOrders: { $sum: { $cond: [isDelivered, 1, 0] } },
          cancelledOrders: { $sum: { $cond: [{ $eq: ['$status', ORDER_STATUS.CANCELLED] }, 1, 0] } },
        },
      },
    ]),
    Order.aggregate([
      { $match: { shop: shopId, status: ORDER_STATUS.DELIVERED, deliveredAt: { $gte: since } } },
      {
        $group: {
          _id: { y: { $year: '$deliveredAt' }, m: { $month: '$deliveredAt' } },
          amount: { $sum: '$total' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.y': -1, '_id.m': -1 } },
    ]),
    Order.aggregate([
      { $match: { shop: shopId, status: ORDER_STATUS.DELIVERED } },
      { $group: { _id: '$paymentMethod', amount: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { amount: -1 } },
    ]),
    Order.find({ shop: shopId, status: ORDER_STATUS.DELIVERED })
      .sort('-deliveredAt')
      .limit(20)
      .select('orderNumber total paymentMethod payment.status deliveredAt')
      .lean(),
  ]);

  res.json({
    totals: totals[0] || {
      earned: 0,
      received: 0,
      pending: 0,
      awaitingPayment: 0,
      deliveredOrders: 0,
      cancelledOrders: 0,
    },
    monthly: monthly.map((m) => ({
      month: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`,
      amount: m.amount,
      orders: m.orders,
    })),
    byMethod,
    recent,
    commissionNote: 'Phase 1: 0% commission. You keep 100% of every sale.',
  });
}
