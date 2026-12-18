import { CATEGORY_STATUS, LIMITS, REVIEW_ACTION } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { isId, randomSuffix, slugify, str } from '../../utils/validators.js';
import Product from '../products/product.model.js';
import Category from './category.model.js';
import { assertUniqueName, readCategory, readCategoryRequest } from './category.validation.js';

const newSlug = (name) => `${slugify(name)}-${randomSuffix(3)}`;

async function findCategory(id) {
  if (!isId(id)) throw AppError.badRequest(MESSAGES.invalid('category'));
  const category = await Category.findById(id);
  if (!category) throw AppError.notFound(MESSAGES.notFound('Category'));
  return category;
}

/* ------------------------------ Public ------------------------------ */

// GET /api/categories  -> tree of visible categories
export async function listCategories(_req, res) {
  const all = await Category.find(Category.visibleFilter())
    .sort('sortOrder name')
    .select('-requestedBy -requestNote -rejectionReason')
    .lean();
  const tree = all
    .filter((c) => !c.parent)
    .map((p) => ({ ...p, children: all.filter((c) => String(c.parent) === String(p._id)) }));
  res.json({ categories: tree });
}

/* ------------------------------ Seller requests ------------------------------ */

// POST /api/categories/requests   { name, parent?, note? }
export async function requestCategory(req, res) {
  const data = await readCategoryRequest(req.body);
  const pending = await Category.countDocuments({ requestedBy: req.user._id, status: CATEGORY_STATUS.PENDING });
  if (pending >= LIMITS.CATEGORY_REQUESTS_PENDING_MAX) {
    throw AppError.tooMany(
      `You already have ${pending} requests waiting for approval. Please wait for the team to review them.`
    );
  }
  await assertUniqueName(data.name, data.parent);
  const category = await Category.create({
    ...data,
    slug: newSlug(data.name),
    status: CATEGORY_STATUS.PENDING,
    isActive: false,
    requestedBy: req.user._id,
  });
  res.status(201).json({ category, message: 'Request sent. You can use this category once our team approves it.' });
}

// GET /api/categories/requests/mine
export async function myCategoryRequests(req, res) {
  const requests = await Category.find({ requestedBy: req.user._id })
    .sort('-createdAt')
    .limit(20)
    .populate('parent', 'name')
    .lean();
  res.json({ requests });
}

/* ------------------------------ Admin ------------------------------ */

// GET /api/admin/categories  (all, including hidden and requested)
export async function adminListCategories(_req, res) {
  const [categories, counts] = await Promise.all([
    Category.find().sort('sortOrder name').populate('parent', 'name').populate('requestedBy', 'name email').lean(),
    Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const byCategory = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ categories: categories.map((c) => ({ ...c, productCount: byCategory[String(c._id)] || 0 })) });
}

// POST /api/admin/categories
export async function createCategory(req, res) {
  const data = await readCategory(req.body);
  await assertUniqueName(data.name, data.parent);
  const category = await Category.create({ ...data, slug: newSlug(data.name), status: CATEGORY_STATUS.APPROVED });
  res.status(201).json({ category, message: 'Category created.' });
}

// PUT /api/admin/categories/:id
export async function updateCategory(req, res) {
  const category = await findCategory(req.params.id);
  const data = await readCategory(req.body, category._id);
  if (data.parent && (await Category.exists({ parent: category._id }))) {
    throw AppError.badRequest('This category has sub-categories, so it cannot be moved under another one.');
  }
  await assertUniqueName(data.name, data.parent, category._id);
  Object.assign(category, data);
  await category.save();
  res.json({ category, message: 'Category saved.' });
}

// PATCH /api/admin/categories/:id/review   { action: 'approve' | 'reject', reason? }
export async function reviewCategoryRequest(req, res) {
  const category = await findCategory(req.params.id);
  if (category.status !== CATEGORY_STATUS.PENDING) throw AppError.badRequest('This request was already reviewed.');
  if (req.body.action === REVIEW_ACTION.APPROVE) {
    category.status = CATEGORY_STATUS.APPROVED;
    category.isActive = true;
  } else if (req.body.action === REVIEW_ACTION.REJECT) {
    category.status = CATEGORY_STATUS.REJECTED;
    category.isActive = false;
    category.rejectionReason = str(req.body.reason, 300) || 'Please use an existing category.';
  } else {
    throw AppError.badRequest(MESSAGES.invalid('action'));
  }
  await category.save();
  res.json({
    category,
    message: category.status === CATEGORY_STATUS.APPROVED ? 'Category approved and now visible.' : 'Request rejected.',
  });
}

// DELETE /api/admin/categories/:id
export async function deleteCategory(req, res) {
  const category = await findCategory(req.params.id);
  if (await Product.exists({ category: category._id }))
    throw AppError.badRequest('This category has products. Hide it instead of deleting.');
  if (await Category.exists({ parent: category._id }))
    throw AppError.badRequest('Delete or move its sub-categories first.');
  await category.deleteOne();
  res.json({ message: 'Category deleted.' });
}
