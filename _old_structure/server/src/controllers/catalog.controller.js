// Public catalogue: home page, categories, product search, product page, shop page, meta.
import Banner from '../models/Banner.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import Shop from '../models/Shop.js';
import { env } from '../config/env.js';
import { COURIERS, PAYMENT_METHODS } from '../utils/constants.js';
import { AppError, escapeRegex, isId, pageMeta, paginate } from '../utils/helpers.js';

const SHOP_CARD = 'name slug logo city rating isVerified';
const CARD_FIELDS = '-description -options -views -rejectionReason -isApproved -fulfillmentType';

/** Products shown to the public must be active and from a shop that is not suspended. */
async function publicFilter() {
  const suspended = await Shop.find({ status: 'suspended' }).distinct('_id');
  return { status: 'active', ...(suspended.length ? { shop: { $nin: suspended } } : {}) };
}

const canSeeHidden = (user, product) =>
  user && (user.role === 'admin' || String(user._id) === String(product.seller?._id || product.seller));

// GET /api/home
export async function home(_req, res) {
  const base = await publicFilter();
  const cards = (query) => query.select(CARD_FIELDS).populate('shop', SHOP_CARD).limit(12).lean();
  const [banners, categories, featured, newArrivals, bestSelling, topShops] = await Promise.all([
    Banner.find({ isActive: true }).sort('sortOrder -createdAt').lean(),
    Category.find({ isActive: true, parent: null }).sort('sortOrder name').lean(),
    cards(Product.find({ ...base, isFeatured: true }).sort('-updatedAt')),
    cards(Product.find(base).sort('-createdAt')),
    cards(Product.find({ ...base, soldCount: { $gt: 0 } }).sort('-soldCount -rating.average')),
    Shop.find({ status: 'active' })
      .sort({ 'rating.average': -1, totalSales: -1, createdAt: 1 })
      .limit(8)
      .select('name slug logo banner city rating totalSales isVerified')
      .lean(),
  ]);
  res.json({ banners, categories, featured, newArrivals, bestSelling, topShops });
}

// GET /api/categories  -> tree of active categories
export async function listCategories(_req, res) {
  const all = await Category.find({ isActive: true }).sort('sortOrder name').lean();
  const parents = all.filter((c) => !c.parent);
  const tree = parents.map((p) => ({ ...p, children: all.filter((c) => String(c.parent) === String(p._id)) }));
  res.json({ categories: tree });
}

// GET /api/meta
export async function meta(_req, res) {
  const cities = await Product.find({ status: 'active', location: { $ne: '' } }).distinct('location');
  res.json({
    appName: env.appName,
    paymentMethods: PAYMENT_METHODS,
    couriers: COURIERS,
    freeListingLimit: env.freeListingLimit,
    requireProductApproval: env.requireProductApproval,
    cities: cities.sort(),
  });
}

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { effectivePrice: 1, createdAt: -1 },
  price_desc: { effectivePrice: -1, createdAt: -1 },
  best_selling: { soldCount: -1, createdAt: -1 },
  rating: { 'rating.average': -1, 'rating.count': -1 },
};

// GET /api/products?q=&category=&minPrice=&maxPrice=&city=&rating=&condition=&sort=&page=&shop=
export async function listProducts(req, res) {
  const { page, limit, skip } = paginate(req.query, 24);
  const filter = await publicFilter();
  const and = [];

  const q = String(req.query.q || '').trim().slice(0, 100);
  if (q) {
    for (const word of q.split(/\s+/).slice(0, 8)) {
      const re = new RegExp(escapeRegex(word), 'i');
      and.push({ $or: [{ title: re }, { description: re }] });
    }
  }

  if (req.query.category) {
    const key = String(req.query.category);
    const cat = await Category.findOne(isId(key) ? { _id: key } : { slug: key }).lean();
    if (!cat) return res.json({ products: [], ...pageMeta(0, page, limit), category: null });
    const children = await Category.find({ parent: cat._id }).distinct('_id');
    filter.category = { $in: [cat._id, ...children] };
    res.locals.category = cat;
  }

  const min = Number(req.query.minPrice);
  const max = Number(req.query.maxPrice);
  if (req.query.minPrice && Number.isFinite(min)) filter.effectivePrice = { ...filter.effectivePrice, $gte: min };
  if (req.query.maxPrice && Number.isFinite(max)) filter.effectivePrice = { ...filter.effectivePrice, $lte: max };

  if (req.query.city) filter.location = new RegExp(`^${escapeRegex(String(req.query.city))}$`, 'i');
  const rating = Number(req.query.rating);
  if (rating >= 1 && rating <= 5) filter['rating.average'] = { $gte: rating };
  if (['new', 'used', 'refurbished'].includes(req.query.condition)) filter.condition = req.query.condition;
  if (req.query.shop && isId(req.query.shop)) {
    // keep the suspended-shop exclusion while narrowing to one shop
    filter.shop = filter.shop ? { ...filter.shop, $eq: req.query.shop } : req.query.shop;
  }
  if (and.length) filter.$and = and;

  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [products, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).select(CARD_FIELDS).populate('shop', SHOP_CARD).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ products, ...pageMeta(total, page, limit), category: res.locals.category || null });
}

// GET /api/products/:slug   (slug or id)
export async function getProduct(req, res) {
  const key = req.params.slug;
  const product = await Product.findOne(isId(key) ? { _id: key } : { slug: key })
    .populate('shop', 'name slug logo city rating isVerified totalSales createdAt paymentMethods shippingFee status owner')
    .populate('category', 'name slug parent')
    .lean();
  if (!product) throw new AppError('Product not found.', 404);

  const hidden = product.status !== 'active' || product.shop?.status === 'suspended';
  if (hidden && !canSeeHidden(req.user, product)) {
    throw new AppError('This product is no longer available.', 404);
  }
  // Seller-only details are not shown to buyers.
  if (!canSeeHidden(req.user, product)) {
    delete product.fulfillmentType;
    delete product.rejectionReason;
  }

  Product.updateOne({ _id: product._id }, { $inc: { views: 1 } }).catch(() => {});

  const base = await publicFilter();
  const [related, reviews] = await Promise.all([
    Product.find({ ...base, category: product.category?._id, _id: { $ne: product._id } })
      .sort('-soldCount -createdAt')
      .limit(12)
      .select(CARD_FIELDS)
      .populate('shop', SHOP_CARD)
      .lean(),
    Review.find({ product: product._id }).sort('-createdAt').limit(10).populate('buyer', 'name avatar').lean(),
  ]);
  res.json({ product, related, reviews });
}

// GET /api/products/:id/reviews?page=
export async function productReviews(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid product.', 400);
  const { page, limit, skip } = paginate(req.query, 10, 50);
  const filter = { product: req.params.id };
  const [reviews, total] = await Promise.all([
    Review.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('buyer', 'name avatar').lean(),
    Review.countDocuments(filter),
  ]);
  res.json({ reviews, ...pageMeta(total, page, limit) });
}

// GET /api/shops/:slug
export async function getShop(req, res) {
  const shop = await Shop.findOne({ slug: req.params.slug })
    .select('-paymentAccounts')
    .populate('owner', 'name createdAt')
    .lean();
  if (!shop) throw new AppError('Shop not found.', 404);
  const isOwner = req.user && String(req.user._id) === String(shop.owner._id);
  if (shop.status === 'suspended' && !isOwner && req.user?.role !== 'admin') {
    throw new AppError('This shop is currently unavailable.', 404);
  }
  const [productCount, reviews] = await Promise.all([
    Product.countDocuments({ shop: shop._id, status: 'active' }),
    Review.find({ shop: shop._id }).sort('-createdAt').limit(6).populate('buyer', 'name').populate('product', 'title slug').lean(),
  ]);
  res.json({ shop, productCount, reviews });
}
