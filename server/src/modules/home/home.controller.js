import { env } from '../../config/env.js';
import { COURIERS, PAYMENT_METHOD_OPTIONS, PRODUCT_STATUS, SHOP_STATUS } from '../../constants/enums.js';
import Banner from '../banners/banner.model.js';
import Category from '../categories/category.model.js';
import Product from '../products/product.model.js';
import { CARD_FIELDS, SHOP_CARD_FIELDS, publicProductFilter } from '../products/product.service.js';
import Shop from '../shops/shop.model.js';

// GET /api/health
export function health(_req, res) {
  res.json({ ok: true, time: new Date().toISOString() });
}

// GET /api/home  -> everything the homepage needs in one request
export async function home(_req, res) {
  const base = await publicProductFilter();
  const cards = (query) => query.select(CARD_FIELDS).populate('shop', SHOP_CARD_FIELDS).limit(12).lean();
  const [banners, categories, featured, newArrivals, bestSelling, topShops] = await Promise.all([
    Banner.find({ isActive: true }).sort('sortOrder -createdAt').lean(),
    Category.find({ ...Category.visibleFilter(), parent: null })
      .sort('sortOrder name')
      .select('name slug icon image')
      .lean(),
    cards(Product.find({ ...base, isFeatured: true }).sort('-updatedAt')),
    cards(Product.find(base).sort('-createdAt')),
    cards(Product.find({ ...base, soldCount: { $gt: 0 } }).sort('-soldCount -rating.average')),
    Shop.find({ status: SHOP_STATUS.ACTIVE })
      .sort({ 'rating.average': -1, totalSales: -1, createdAt: 1 })
      .limit(8)
      .select('name slug logo banner city rating totalSales isVerified')
      .lean(),
  ]);
  res.json({ banners, categories, featured, newArrivals, bestSelling, topShops });
}

// GET /api/meta  -> settings the client needs (payment methods, couriers, limits, cities)
export async function meta(_req, res) {
  const cities = await Product.find({ status: PRODUCT_STATUS.ACTIVE, location: { $ne: '' } }).distinct('location');
  res.json({
    appName: env.appName,
    paymentMethods: PAYMENT_METHOD_OPTIONS,
    couriers: COURIERS,
    freeListingLimit: env.freeListingLimit,
    requireProductApproval: env.requireProductApproval,
    cities: cities.sort(),
  });
}
