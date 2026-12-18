// Admin: product approvals, removal and homepage features.
import { PRODUCT_ACTION, PRODUCT_STATUS, values } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { countsToMap, pageMeta, paginate } from '../../utils/pagination.js';
import { escapeRegex, isId, str } from '../../utils/validators.js';
import Product from './product.model.js';

async function findProduct(id) {
  if (!isId(id)) throw AppError.badRequest(MESSAGES.invalid('product'));
  const product = await Product.findById(id);
  if (!product) throw AppError.notFound(MESSAGES.notFound('Product'));
  return product;
}

// GET /api/admin/products?status=&q=&page=
export async function listProducts(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = {};
  if (values(PRODUCT_STATUS).includes(req.query.status)) filter.status = req.query.status;
  if (req.query.featured === 'true') filter.isFeatured = true;
  const q = str(req.query.q, 100);
  if (q) filter.title = new RegExp(escapeRegex(q), 'i');
  const [products, total, counts] = await Promise.all([
    Product.find(filter)
      .sort(filter.status === PRODUCT_STATUS.PENDING ? 'createdAt' : '-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('shop', 'name slug')
      .populate('category', 'name')
      .lean(),
    Product.countDocuments(filter),
    Product.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({ products, ...pageMeta(total, page, limit), counts: countsToMap(counts) });
}

const ACTION_RESULT = {
  [PRODUCT_ACTION.APPROVE]: (p) => {
    p.status = PRODUCT_STATUS.ACTIVE;
    p.isApproved = true;
    p.rejectionReason = '';
  },
  [PRODUCT_ACTION.REJECT]: (p, reason) => {
    p.status = PRODUCT_STATUS.REJECTED;
    p.isApproved = false;
    p.isFeatured = false;
    p.rejectionReason = reason || 'Does not meet our listing guidelines.';
  },
  [PRODUCT_ACTION.REMOVE]: (p, reason) => {
    p.status = PRODUCT_STATUS.REMOVED;
    p.isFeatured = false;
    p.rejectionReason = reason || 'Removed by admin.';
  },
};
const ACTION_DONE = {
  [PRODUCT_ACTION.APPROVE]: 'approved',
  [PRODUCT_ACTION.REJECT]: 'rejected',
  [PRODUCT_ACTION.REMOVE]: 'removed',
};

// PATCH /api/admin/products/:id/status   { action: 'approve' | 'reject' | 'remove', reason? }
export async function moderateProduct(req, res) {
  const apply = ACTION_RESULT[req.body.action];
  if (!apply) throw AppError.badRequest(MESSAGES.invalid('action'));
  const product = await findProduct(req.params.id);
  apply(product, str(req.body.reason, 300));
  await product.save();
  res.json({ product, message: `Product ${ACTION_DONE[req.body.action]}.` });
}

// PATCH /api/admin/products/:id/feature   { isFeatured }
export async function featureProduct(req, res) {
  const product = await findProduct(req.params.id);
  const isFeatured = req.body.isFeatured === true;
  if (isFeatured && product.status !== PRODUCT_STATUS.ACTIVE)
    throw AppError.badRequest('Only active products can be featured.');
  product.isFeatured = isFeatured;
  await product.save();
  res.json({ product, message: isFeatured ? 'Added to Featured.' : 'Removed from Featured.' });
}
