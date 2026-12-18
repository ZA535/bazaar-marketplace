// Seller product management with the Phase 1 free listing limit.
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { CONDITIONS, FULFILLMENT_TYPES, LISTED_STATUSES, PRODUCT_STATUSES } from '../utils/constants.js';
import { AppError, escapeRegex, isId, num, pageMeta, paginate, randomSuffix, slugify, str } from '../utils/helpers.js';

export const LIMIT_MESSAGE = 'Upgrade to list more - Coming Soon';

async function listedCount(sellerId, exceptId) {
  return Product.countDocuments({
    seller: sellerId,
    status: { $in: LISTED_STATUSES },
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
}

async function assertUnderLimit(sellerId, exceptId) {
  const used = await listedCount(sellerId, exceptId);
  if (used >= env.freeListingLimit) {
    throw new AppError(
      `You have reached the free limit of ${env.freeListingLimit} active products. ${LIMIT_MESSAGE}`,
      403,
      { code: 'LISTING_LIMIT', limit: env.freeListingLimit, used }
    );
  }
}

async function readProductInput(body) {
  const title = str(body.title, 150);
  if (title.length < 5) throw new AppError('Title must be at least 5 characters.', 400);

  if (!isId(body.category)) throw new AppError('Please choose a category.', 400);
  const category = await Category.findOne({ _id: body.category, isActive: true });
  if (!category) throw new AppError('Please choose a valid category.', 400);

  const price = num(body.price);
  if (!price || price < 1) throw new AppError('Enter a price of at least Rs. 1.', 400);
  let discountPrice = num(body.discountPrice);
  if (Number.isNaN(discountPrice) || (discountPrice !== null && discountPrice < 0)) {
    throw new AppError('Discount price is not valid.', 400);
  }
  if (discountPrice === 0) discountPrice = null;
  if (discountPrice !== null && discountPrice >= price) {
    throw new AppError('Discount price must be lower than the price.', 400);
  }

  const stock = num(body.stock);
  if (stock === null || Number.isNaN(stock) || stock < 0 || !Number.isInteger(stock)) {
    throw new AppError('Stock must be a whole number (0 or more).', 400);
  }

  const images = (Array.isArray(body.images) ? body.images : [])
    .map((src) => str(src, 300))
    .filter((src) => src.startsWith('/uploads/') || /^https?:\/\//.test(src));
  if (images.length < 1) throw new AppError('Add at least 1 product image.', 400);
  if (images.length > 6) throw new AppError('You can add up to 6 images.', 400);

  const options = (Array.isArray(body.options) ? body.options : [])
    .map((o) => ({
      name: str(o?.name, 30),
      values: [...new Set((Array.isArray(o?.values) ? o.values : []).map((v) => str(v, 40)).filter(Boolean))].slice(0, 30),
    }))
    .filter((o) => o.name && o.values.length)
    .slice(0, 4);

  return {
    title,
    category: category._id,
    description: str(body.description, 5000),
    price,
    discountPrice,
    stock,
    images,
    options,
    fulfillmentType: FULFILLMENT_TYPES.includes(body.fulfillmentType) ? body.fulfillmentType : 'own_stock',
    condition: CONDITIONS.includes(body.condition) ? body.condition : 'new',
  };
}

async function ownProduct(req) {
  if (!isId(req.params.id)) throw new AppError('Invalid product.', 400);
  const product = await Product.findOne({ _id: req.params.id, seller: req.user._id });
  if (!product) throw new AppError('Product not found.', 404);
  return product;
}

// GET /api/seller/products?status=&q=&page=
export async function myProducts(req, res) {
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const filter = { seller: req.user._id };
  if (PRODUCT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.q) filter.title = new RegExp(escapeRegex(String(req.query.q).slice(0, 100)), 'i');
  const [products, total, used, counts] = await Promise.all([
    Product.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('category', 'name').lean(),
    Product.countDocuments(filter),
    listedCount(req.user._id),
    Product.aggregate([{ $match: { seller: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    products,
    ...pageMeta(total, page, limit),
    counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
    listing: { used, limit: env.freeListingLimit, canAdd: used < env.freeListingLimit, message: LIMIT_MESSAGE },
  });
}

// GET /api/seller/products/:id
export async function myProduct(req, res) {
  const product = await ownProduct(req);
  res.json({ product });
}

// POST /api/seller/products
export async function createProduct(req, res) {
  await assertUnderLimit(req.user._id);
  const data = await readProductInput(req.body);
  const approved = !env.requireProductApproval;
  const product = await Product.create({
    ...data,
    seller: req.user._id,
    shop: req.shop._id,
    slug: `${slugify(data.title)}-${randomSuffix(6)}`,
    location: req.shop.city,
    status: approved ? 'active' : 'pending',
    isApproved: approved,
  });
  res.status(201).json({
    product,
    message: approved ? 'Product is live!' : 'Product submitted. It will go live once our team approves it.',
  });
}

// PUT /api/seller/products/:id
export async function updateProduct(req, res) {
  const product = await ownProduct(req);
  if (product.status === 'removed') {
    throw new AppError('This product was removed by the admin and cannot be edited.', 403);
  }
  const data = await readProductInput(req.body);
  let message = 'Product updated.';
  if (product.status === 'rejected') {
    // Fixing a rejected product sends it back for review (counts towards the limit again).
    await assertUnderLimit(req.user._id, product._id);
    product.status = 'pending';
    product.rejectionReason = '';
    message = 'Product updated and sent for review again.';
  }
  Object.assign(product, data, { location: req.shop.city });
  await product.save();
  res.json({ product, message });
}

// PATCH /api/seller/products/:id/status   { action: 'pause' | 'activate' }
export async function setProductStatus(req, res) {
  const product = await ownProduct(req);
  const { action } = req.body;
  if (action === 'pause') {
    if (!['active', 'pending'].includes(product.status)) throw new AppError('Only listed products can be paused.', 400);
    product.status = 'paused';
  } else if (action === 'activate') {
    if (product.status !== 'paused') throw new AppError('Only paused products can be activated.', 400);
    await assertUnderLimit(req.user._id, product._id);
    product.status = product.isApproved ? 'active' : 'pending';
  } else {
    throw new AppError('Unknown action.', 400);
  }
  await product.save();
  res.json({ product, message: action === 'pause' ? 'Product paused.' : 'Product is listed again.' });
}

// DELETE /api/seller/products/:id
export async function deleteProduct(req, res) {
  const product = await ownProduct(req);
  await product.deleteOne();
  await User.updateMany({}, { $pull: { cart: { product: product._id }, wishlist: product._id } });
  res.json({ message: 'Product deleted.' });
}
