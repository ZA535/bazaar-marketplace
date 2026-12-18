// Seller's own shop: create, update, dashboard stats, earnings.
import mongoose from 'mongoose';
import Shop from '../models/Shop.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { env } from '../config/env.js';
import { LISTED_STATUSES, SELLER_PAYMENT_METHODS } from '../utils/constants.js';
import { AppError, isEmail, normalizePhone, num, randomSuffix, serializeUser, slugify, str } from '../utils/helpers.js';

function readShopInput(body, user) {
  const name = str(body.name, 60);
  const city = str(body.city, 60);
  if (name.length < 3) throw new AppError('Shop name must be at least 3 characters.', 400);
  if (!city) throw new AppError('Please choose your city.', 400);

  const phone = body.phone ? normalizePhone(body.phone) : user.phone;
  if (!phone) throw new AppError('Enter a valid shop phone number, e.g. 03001234567.', 400);
  const email = str(body.email, 120).toLowerCase();
  if (email && !isEmail(email)) throw new AppError('Enter a valid shop email.', 400);

  const shippingFee = num(body.shippingFee) ?? 0;
  if (Number.isNaN(shippingFee) || shippingFee < 0) throw new AppError('Shipping fee must be 0 or more.', 400);

  const methods = [...new Set((Array.isArray(body.paymentMethods) ? body.paymentMethods : ['cod']).map(String))].filter(
    (m) => SELLER_PAYMENT_METHODS.includes(m)
  );
  if (!methods.length) throw new AppError('Choose at least one payment method for buyers.', 400);

  const acc = body.paymentAccounts || {};
  const wallet = (w = {}) => ({ accountTitle: str(w.accountTitle, 80), accountNumber: str(w.accountNumber, 40) });
  const paymentAccounts = {
    jazzcash: wallet(acc.jazzcash),
    easypaisa: wallet(acc.easypaisa),
    bank: {
      bankName: str(acc.bank?.bankName, 80),
      accountTitle: str(acc.bank?.accountTitle, 80),
      accountNumber: str(acc.bank?.accountNumber, 40),
      iban: str(acc.bank?.iban, 34).replace(/\s/g, '').toUpperCase(),
    },
  };
  for (const m of ['jazzcash', 'easypaisa']) {
    if (methods.includes(m)) {
      const w = paymentAccounts[m];
      if (!w.accountTitle || !normalizePhone(w.accountNumber)) {
        throw new AppError(`Add your ${m === 'jazzcash' ? 'JazzCash' : 'EasyPaisa'} account title and mobile number.`, 400);
      }
      w.accountNumber = normalizePhone(w.accountNumber);
    }
  }
  if (methods.includes('bank')) {
    const b = paymentAccounts.bank;
    if (!b.bankName || !b.accountTitle || !(b.accountNumber || b.iban)) {
      throw new AppError('Add your bank name, account title and account number or IBAN.', 400);
    }
  }

  return {
    name,
    city,
    phone,
    email,
    description: str(body.description, 1000),
    address: str(body.address, 300),
    logo: str(body.logo, 300),
    banner: str(body.banner, 300),
    shippingFee,
    paymentMethods: methods,
    paymentAccounts,
  };
}

async function assertNameFree(name, exceptId) {
  const clash = await Shop.findOne({
    name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (clash) throw new AppError('A shop with this name already exists. Please choose another name.', 409);
}

// POST /api/shops   (any verified user without a shop)
export async function createShop(req, res) {
  if (await Shop.exists({ owner: req.user._id })) throw new AppError('You already have a shop.', 409);
  const data = readShopInput(req.body, req.user);
  await assertNameFree(data.name);
  const shop = await Shop.create({ ...data, owner: req.user._id, slug: `${slugify(data.name)}-${randomSuffix(4)}` });
  if (req.user.role === 'buyer') {
    req.user.role = 'seller';
    await req.user.save();
  }
  res.status(201).json({ shop, user: serializeUser(req.user, shop), message: 'Your shop is ready! Add your first product.' });
}

// GET /api/seller/shop
export async function getMyShop(req, res) {
  res.json({ shop: req.shop });
}

// PUT /api/seller/shop
export async function updateMyShop(req, res) {
  const data = readShopInput(req.body, req.user);
  await assertNameFree(data.name, req.shop._id);
  const cityChanged = data.city !== req.shop.city;
  Object.assign(req.shop, data);
  await req.shop.save();
  if (cityChanged) await Product.updateMany({ shop: req.shop._id }, { location: data.city });
  res.json({ shop: req.shop, message: 'Shop profile saved.' });
}

// GET /api/seller/stats
export async function sellerStats(req, res) {
  const shopId = req.shop._id;
  const [productGroups, orderGroups, money, recentOrders, lowStock] = await Promise.all([
    Product.aggregate([{ $match: { shop: shopId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { shop: shopId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([
      { $match: { shop: shopId, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: null,
          earned: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$total', 0] } },
          pending: { $sum: { $cond: [{ $ne: ['$status', 'delivered'] }, '$total', 0] } },
        },
      },
    ]),
    Order.find({ shop: shopId }).sort('-createdAt').limit(5).populate('buyer', 'name').lean(),
    Product.find({ shop: shopId, status: 'active', stock: { $lte: 3 } }).sort('stock').limit(5).select('title slug stock images').lean(),
  ]);
  const toMap = (groups) => Object.fromEntries(groups.map((g) => [g._id, g.count]));
  const products = toMap(productGroups);
  res.json({
    products,
    orders: toMap(orderGroups),
    listing: { used: LISTED_STATUSES.reduce((s, k) => s + (products[k] || 0), 0), limit: env.freeListingLimit },
    earnings: { earned: money[0]?.earned || 0, pending: money[0]?.pending || 0 },
    recentOrders,
    lowStock,
  });
}

// GET /api/seller/earnings
export async function sellerEarnings(req, res) {
  const shopId = new mongoose.Types.ObjectId(String(req.shop._id));
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [totals, monthly, byMethod, recent] = await Promise.all([
    Order.aggregate([
      { $match: { shop: shopId } },
      {
        $group: {
          _id: null,
          earned: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$total', 0] } },
          received: { $sum: { $cond: [{ $eq: ['$payment.status', 'paid'] }, '$total', 0] } },
          pending: { $sum: { $cond: [{ $in: ['$status', ['placed', 'accepted', 'shipped']] }, '$total', 0] } },
          awaitingPayment: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$status', 'delivered'] }, { $ne: ['$payment.status', 'paid'] }] }, '$total', 0],
            },
          },
          deliveredOrders: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          cancelledOrders: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
        },
      },
    ]),
    Order.aggregate([
      { $match: { shop: shopId, status: 'delivered', deliveredAt: { $gte: sixMonthsAgo } } },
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
      { $match: { shop: shopId, status: 'delivered' } },
      { $group: { _id: '$paymentMethod', amount: { $sum: '$total' }, orders: { $sum: 1 } } },
      { $sort: { amount: -1 } },
    ]),
    Order.find({ shop: shopId, status: 'delivered' })
      .sort('-deliveredAt')
      .limit(20)
      .select('orderNumber total paymentMethod payment.status deliveredAt')
      .lean(),
  ]);

  res.json({
    totals: totals[0] || { earned: 0, received: 0, pending: 0, awaitingPayment: 0, deliveredOrders: 0, cancelledOrders: 0 },
    monthly: monthly.map((m) => ({ month: `${m._id.y}-${String(m._id.m).padStart(2, '0')}`, amount: m.amount, orders: m.orders })),
    byMethod,
    recent,
    commissionNote: 'Phase 1: 0% commission. You keep 100% of every sale.',
  });
}
