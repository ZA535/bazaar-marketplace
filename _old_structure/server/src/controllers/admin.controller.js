// Admin: platform overview, users, product approvals, shops, categories, banners.
import Banner from '../models/Banner.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';
import User from '../models/User.js';
import { PRODUCT_STATUSES } from '../utils/constants.js';
import { AppError, escapeRegex, isId, num, pageMeta, paginate, randomSuffix, slugify, str } from '../utils/helpers.js';

const toMap = (groups) => Object.fromEntries(groups.map((g) => [g._id, g.count]));

// GET /api/admin/stats
export async function stats(_req, res) {
  const [users, products, orders, shops, gmv, recentOrders, pendingProducts] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Product.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Shop.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Order.aggregate([{ $match: { status: 'delivered' } }, { $group: { _id: null, total: { $sum: '$total' } } }]),
    Order.find().sort('-createdAt').limit(8).populate('buyer', 'name').populate('shop', 'name slug').lean(),
    Product.find({ status: 'pending' }).sort('createdAt').limit(5).populate('shop', 'name').select('title images price shop createdAt').lean(),
  ]);
  res.json({
    users: toMap(users),
    products: toMap(products),
    orders: toMap(orders),
    shops: toMap(shops),
    deliveredValue: gmv[0]?.total || 0,
    recentOrders,
    pendingProducts,
  });
}

// ---------- Users ----------

// GET /api/admin/users?q=&role=&page=
export async function listUsers(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = {};
  if (['buyer', 'seller', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.blocked === 'true') filter.isBlocked = true;
  if (req.query.q) {
    const re = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 80)), 'i');
    filter.$or = [{ name: re }, { email: re }, { phone: re }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit).select('-cart -wishlist').lean(),
    User.countDocuments(filter),
  ]);
  const shops = await Shop.find({ owner: { $in: users.map((u) => u._id) } }).select('owner name slug status').lean();
  const shopByOwner = Object.fromEntries(shops.map((s) => [String(s.owner), s]));
  res.json({ users: users.map((u) => ({ ...u, shop: shopByOwner[String(u._id)] || null })), ...pageMeta(total, page, limit) });
}

// PATCH /api/admin/users/:id   { isBlocked?, role? }
export async function updateUser(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid user.', 400);
  if (String(req.params.id) === String(req.user._id)) throw new AppError('You cannot change your own admin account here.', 400);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError('User not found.', 404);

  if (typeof req.body.isBlocked === 'boolean') {
    user.isBlocked = req.body.isBlocked;
    // Blocking a seller also hides their shop; unblocking restores it.
    await Shop.updateOne({ owner: user._id }, { status: user.isBlocked ? 'suspended' : 'active' });
  }
  if (req.body.role) {
    if (!['buyer', 'seller', 'admin'].includes(req.body.role)) throw new AppError('Invalid role.', 400);
    if (req.body.role === 'seller' && !(await Shop.exists({ owner: user._id }))) {
      throw new AppError('This user has no shop yet. They become a seller by creating one.', 400);
    }
    user.role = req.body.role;
  }
  await user.save();
  res.json({ user, message: 'User updated.' });
}

// ---------- Products ----------

// GET /api/admin/products?status=&q=&page=
export async function listProducts(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = {};
  if (PRODUCT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.q) filter.title = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 100)), 'i');
  const [products, total, counts] = await Promise.all([
    Product.find(filter)
      .sort(filter.status === 'pending' ? 'createdAt' : '-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('shop', 'name slug')
      .populate('category', 'name')
      .lean(),
    Product.countDocuments(filter),
    Product.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({ products, ...pageMeta(total, page, limit), counts: toMap(counts) });
}

// PATCH /api/admin/products/:id/status   { action: 'approve' | 'reject' | 'remove', reason? }
export async function moderateProduct(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid product.', 400);
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  const reason = str(req.body.reason, 300);

  switch (req.body.action) {
    case 'approve':
      product.status = 'active';
      product.isApproved = true;
      product.rejectionReason = '';
      break;
    case 'reject':
      product.status = 'rejected';
      product.isApproved = false;
      product.isFeatured = false;
      product.rejectionReason = reason || 'Does not meet our listing guidelines.';
      break;
    case 'remove':
      product.status = 'removed';
      product.isFeatured = false;
      product.rejectionReason = reason || 'Removed by admin.';
      break;
    default:
      throw new AppError('Unknown action.', 400);
  }
  await product.save();
  res.json({ product, message: `Product ${req.body.action === 'approve' ? 'approved' : req.body.action === 'reject' ? 'rejected' : 'removed'}.` });
}

// PATCH /api/admin/products/:id/feature   { isFeatured }
export async function featureProduct(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid product.', 400);
  const product = await Product.findById(req.params.id);
  if (!product) throw new AppError('Product not found.', 404);
  if (req.body.isFeatured && product.status !== 'active') throw new AppError('Only active products can be featured.', 400);
  product.isFeatured = Boolean(req.body.isFeatured);
  await product.save();
  res.json({ product, message: product.isFeatured ? 'Added to Featured.' : 'Removed from Featured.' });
}

// ---------- Shops ----------

// GET /api/admin/shops?q=&status=&page=
export async function listShops(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = {};
  if (['active', 'suspended'].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.q) filter.name = new RegExp(escapeRegex(String(req.query.q).trim().slice(0, 80)), 'i');
  const [shops, total] = await Promise.all([
    Shop.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('owner', 'name email phone').select('-paymentAccounts').lean(),
    Shop.countDocuments(filter),
  ]);
  const counts = await Product.aggregate([
    { $match: { shop: { $in: shops.map((s) => s._id) } } },
    { $group: { _id: '$shop', count: { $sum: 1 } } },
  ]);
  const byShop = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ shops: shops.map((s) => ({ ...s, productCount: byShop[String(s._id)] || 0 })), ...pageMeta(total, page, limit) });
}

// PATCH /api/admin/shops/:id   { status?, isVerified? }
export async function updateShop(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid shop.', 400);
  const shop = await Shop.findById(req.params.id);
  if (!shop) throw new AppError('Shop not found.', 404);
  if (['active', 'suspended'].includes(req.body.status)) shop.status = req.body.status;
  if (typeof req.body.isVerified === 'boolean') shop.isVerified = req.body.isVerified;
  await shop.save();
  res.json({ shop, message: 'Shop updated.' });
}

// ---------- Categories ----------

// GET /api/admin/categories  (includes inactive)
export async function listAllCategories(_req, res) {
  const categories = await Category.find().sort('sortOrder name').populate('parent', 'name').lean();
  const counts = await Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]);
  const byCat = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({ categories: categories.map((c) => ({ ...c, productCount: byCat[String(c._id)] || 0 })) });
}

async function readCategory(body, selfId) {
  const name = str(body.name, 60);
  if (!name) throw new AppError('Category name is required.', 400);
  let parent = null;
  if (body.parent) {
    if (!isId(body.parent) || String(body.parent) === String(selfId)) throw new AppError('Invalid parent category.', 400);
    const p = await Category.findById(body.parent);
    if (!p) throw new AppError('Parent category not found.', 400);
    if (p.parent) throw new AppError('Only two levels are supported (category > sub-category).', 400);
    parent = p._id;
  }
  return {
    name,
    icon: str(body.icon, 8) || '🛍️',
    image: str(body.image, 300),
    parent,
    sortOrder: num(body.sortOrder) || 0,
    isActive: body.isActive !== false,
  };
}

export async function createCategory(req, res) {
  const data = await readCategory(req.body);
  const category = await Category.create({ ...data, slug: `${slugify(data.name)}-${randomSuffix(3)}` });
  res.status(201).json({ category, message: 'Category created.' });
}

export async function updateCategory(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid category.', 400);
  const category = await Category.findById(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);
  const data = await readCategory(req.body, category._id);
  if (data.parent && (await Category.exists({ parent: category._id }))) {
    throw new AppError('This category has sub-categories, so it cannot be moved under another one.', 400);
  }
  Object.assign(category, data);
  await category.save();
  res.json({ category, message: 'Category saved.' });
}

export async function deleteCategory(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid category.', 400);
  if (await Product.exists({ category: req.params.id })) {
    throw new AppError('This category has products. Hide it instead of deleting.', 400);
  }
  if (await Category.exists({ parent: req.params.id })) {
    throw new AppError('Delete or move its sub-categories first.', 400);
  }
  await Category.deleteOne({ _id: req.params.id });
  res.json({ message: 'Category deleted.' });
}

// ---------- Banners ----------

export async function listBanners(_req, res) {
  res.json({ banners: await Banner.find().sort('sortOrder -createdAt').lean() });
}

function readBanner(body) {
  const image = str(body.image, 300);
  if (!image) throw new AppError('Banner image is required.', 400);
  return {
    title: str(body.title, 100),
    subtitle: str(body.subtitle, 200),
    image,
    link: str(body.link, 300),
    buttonText: str(body.buttonText, 30) || 'Shop now',
    bgColor: /^#[0-9a-f]{3,8}$/i.test(body.bgColor || '') ? body.bgColor : '#1e3a8a',
    sortOrder: num(body.sortOrder) || 0,
    isActive: body.isActive !== false,
  };
}

export async function createBanner(req, res) {
  const banner = await Banner.create(readBanner(req.body));
  res.status(201).json({ banner, message: 'Banner added.' });
}

export async function updateBanner(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid banner.', 400);
  const banner = await Banner.findByIdAndUpdate(req.params.id, readBanner(req.body), { returnDocument: 'after', runValidators: true });
  if (!banner) throw new AppError('Banner not found.', 404);
  res.json({ banner, message: 'Banner saved.' });
}

export async function deleteBanner(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid banner.', 400);
  await Banner.deleteOne({ _id: req.params.id });
  res.json({ message: 'Banner deleted.' });
}
