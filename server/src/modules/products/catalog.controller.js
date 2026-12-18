// Public catalogue: product search and the product page.
import { LIMITS, PRODUCT_CONDITION, PRODUCT_SORT, PRODUCT_STATUS, SHOP_STATUS, values } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { pageMeta, paginate } from '../../utils/pagination.js';
import { escapeRegex, isId, str } from '../../utils/validators.js';
import Category from '../categories/category.model.js';
import Review from '../reviews/review.model.js';
import Product from './product.model.js';
import { CARD_FIELDS, SHOP_CARD_FIELDS, canSeeHidden, publicProductFilter } from './product.service.js';

const SORTS = {
  [PRODUCT_SORT.NEWEST]: { createdAt: -1 },
  [PRODUCT_SORT.PRICE_ASC]: { effectivePrice: 1, createdAt: -1 },
  [PRODUCT_SORT.PRICE_DESC]: { effectivePrice: -1, createdAt: -1 },
  [PRODUCT_SORT.BEST_SELLING]: { soldCount: -1, createdAt: -1 },
  [PRODUCT_SORT.RATING]: { 'rating.average': -1, 'rating.count': -1 },
};

// GET /api/products?q=&category=&minPrice=&maxPrice=&city=&rating=&condition=&sort=&page=&shop=
export async function listProducts(req, res) {
  const { page, limit, skip } = paginate(req.query, 24);
  const filter = await publicProductFilter();
  const and = [];

  const q = str(req.query.q, 100);
  if (q) {
    for (const word of q.split(/\s+/).slice(0, LIMITS.SEARCH_WORDS_MAX)) {
      const re = new RegExp(escapeRegex(word), 'i');
      and.push({ $or: [{ title: re }, { description: re }] });
    }
  }

  let category = null;
  const categoryKey = str(req.query.category, 100);
  if (categoryKey) {
    category = await Category.findOne({
      ...(isId(categoryKey) ? { _id: categoryKey } : { slug: categoryKey }),
      ...Category.visibleFilter(),
    }).lean();
    if (!category) return res.json({ products: [], ...pageMeta(0, page, limit), category: null });
    const children = await Category.find({ parent: category._id, ...Category.visibleFilter() }).distinct('_id');
    filter.category = { $in: [category._id, ...children] };
  }

  const min = Number(str(req.query.minPrice, 12));
  const max = Number(str(req.query.maxPrice, 12));
  if (str(req.query.minPrice) && Number.isFinite(min)) filter.effectivePrice = { ...filter.effectivePrice, $gte: min };
  if (str(req.query.maxPrice) && Number.isFinite(max)) filter.effectivePrice = { ...filter.effectivePrice, $lte: max };

  const city = str(req.query.city, 60);
  if (city) filter.location = new RegExp(`^${escapeRegex(city)}$`, 'i');
  const rating = Number(str(req.query.rating, 3));
  if (rating >= 1 && rating <= 5) filter['rating.average'] = { $gte: rating };
  if (values(PRODUCT_CONDITION).includes(req.query.condition)) filter.condition = req.query.condition;
  const shopId = str(req.query.shop, 24);
  if (isId(shopId)) filter.shop = filter.shop ? { ...filter.shop, $eq: shopId } : shopId;
  if (and.length) filter.$and = and;

  const sort = SORTS[req.query.sort] || SORTS[PRODUCT_SORT.NEWEST];
  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select(CARD_FIELDS)
      .populate('shop', SHOP_CARD_FIELDS)
      .lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ products, ...pageMeta(total, page, limit), category });
}

// GET /api/products/:slug   (slug or id)
export async function getProduct(req, res) {
  const key = str(req.params.slug, 120);
  const product = await Product.findOne(isId(key) ? { _id: key } : { slug: key })
    .populate('shop', 'name slug logo city rating isVerified totalSales createdAt paymentMethods shippingFee status')
    .populate('category', 'name slug parent')
    .lean();
  if (!product) throw AppError.notFound(MESSAGES.notFound('Product'));

  const privileged = canSeeHidden(req.user, product);
  const hidden = product.status !== PRODUCT_STATUS.ACTIVE || product.shop?.status === SHOP_STATUS.SUSPENDED;
  if (hidden && !privileged) throw AppError.notFound('This product is no longer available.');
  if (!privileged) {
    delete product.fulfillmentType;
    delete product.rejectionReason;
    delete product.isApproved;
  }

  Product.updateOne({ _id: product._id }, { $inc: { views: 1 } }).catch(() => {});

  const base = await publicProductFilter();
  const [related, reviews] = await Promise.all([
    Product.find({ ...base, category: product.category?._id, _id: { $ne: product._id } })
      .sort('-soldCount -createdAt')
      .limit(12)
      .select(CARD_FIELDS)
      .populate('shop', SHOP_CARD_FIELDS)
      .lean(),
    Review.find({ product: product._id }).sort('-createdAt').limit(10).populate('buyer', 'name avatar').lean(),
  ]);
  res.json({ product, related, reviews });
}

// GET /api/products/:id/reviews?page=
export async function productReviews(req, res) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('product'));
  const { page, limit, skip } = paginate(req.query, 10, 50);
  const filter = { product: req.params.id };
  const [reviews, total] = await Promise.all([
    Review.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('buyer', 'name avatar').lean(),
    Review.countDocuments(filter),
  ]);
  res.json({ reviews, ...pageMeta(total, page, limit) });
}
