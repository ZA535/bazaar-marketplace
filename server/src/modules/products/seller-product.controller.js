// Seller product management with the Phase 1 free listing limit.
import { env } from '../../config/env.js';
import { ERROR_CODE, LISTED_PRODUCT_STATUSES, PRODUCT_ACTION, PRODUCT_STATUS, values } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { countsToMap, pageMeta, paginate } from '../../utils/pagination.js';
import { escapeRegex, isId, randomSuffix, slugify, str } from '../../utils/validators.js';
import User from '../users/user.model.js';
import Product from './product.model.js';
import { readProductInput } from './product.validation.js';

export const LIMIT_MESSAGE = 'Upgrade to list more - Coming Soon';

function listedCount(sellerId, exceptId) {
  return Product.countDocuments({
    seller: sellerId,
    status: { $in: LISTED_PRODUCT_STATUSES },
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
}

async function assertUnderLimit(sellerId, exceptId) {
  const used = await listedCount(sellerId, exceptId);
  if (used >= env.freeListingLimit) {
    throw AppError.forbidden(
      `You have reached the free limit of ${env.freeListingLimit} active products. ${LIMIT_MESSAGE}`,
      {
        code: ERROR_CODE.LISTING_LIMIT,
        limit: env.freeListingLimit,
        used,
      }
    );
  }
}

/** Loads one of the logged-in seller's products (never someone else's). */
async function ownProduct(req) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('product'));
  const product = await Product.findOne({ _id: req.params.id, seller: req.user._id });
  if (!product) throw AppError.notFound(MESSAGES.notFound('Product'));
  return product;
}

// GET /api/seller/products?status=&q=&page=
export async function myProducts(req, res) {
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const filter = { seller: req.user._id };
  if (values(PRODUCT_STATUS).includes(req.query.status)) filter.status = req.query.status;
  const q = str(req.query.q, 100);
  if (q) filter.title = new RegExp(escapeRegex(q), 'i');
  const [products, total, used, counts] = await Promise.all([
    Product.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('category', 'name').lean(),
    Product.countDocuments(filter),
    listedCount(req.user._id),
    Product.aggregate([{ $match: { seller: req.user._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({
    products,
    ...pageMeta(total, page, limit),
    counts: countsToMap(counts),
    listing: { used, limit: env.freeListingLimit, canAdd: used < env.freeListingLimit, message: LIMIT_MESSAGE },
  });
}

// GET /api/seller/products/:id
export async function myProduct(req, res) {
  res.json({ product: await ownProduct(req) });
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
    status: approved ? PRODUCT_STATUS.ACTIVE : PRODUCT_STATUS.PENDING,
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
  if (product.status === PRODUCT_STATUS.REMOVED)
    throw AppError.forbidden('This product was removed by the admin and cannot be edited.');
  const data = await readProductInput(req.body);
  let message = 'Product updated.';
  if (product.status === PRODUCT_STATUS.REJECTED) {
    // Fixing a rejected product sends it back for review (counts towards the limit again).
    await assertUnderLimit(req.user._id, product._id);
    product.status = PRODUCT_STATUS.PENDING;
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
  if (action === PRODUCT_ACTION.PAUSE) {
    if (!LISTED_PRODUCT_STATUSES.includes(product.status))
      throw AppError.badRequest('Only listed products can be paused.');
    product.status = PRODUCT_STATUS.PAUSED;
  } else if (action === PRODUCT_ACTION.ACTIVATE) {
    if (product.status !== PRODUCT_STATUS.PAUSED) throw AppError.badRequest('Only paused products can be activated.');
    await assertUnderLimit(req.user._id, product._id);
    product.status = product.isApproved ? PRODUCT_STATUS.ACTIVE : PRODUCT_STATUS.PENDING;
  } else {
    throw AppError.badRequest(MESSAGES.invalid('action'));
  }
  await product.save();
  res.json({ product, message: action === PRODUCT_ACTION.PAUSE ? 'Product paused.' : 'Product is listed again.' });
}

// DELETE /api/seller/products/:id
export async function deleteProduct(req, res) {
  const product = await ownProduct(req);
  await product.deleteOne();
  await User.updateMany(
    { $or: [{ 'cart.product': product._id }, { wishlist: product._id }] },
    { $pull: { cart: { product: product._id }, wishlist: product._id } }
  );
  res.json({ message: 'Product deleted.' });
}
