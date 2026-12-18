// Admin: platform overview, users, shops and all orders.
import { CATEGORY_STATUS, PRODUCT_STATUS, ROLES, SHOP_STATUS, ORDER_STATUS, values } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { countsToMap, pageMeta, paginate } from '../../utils/pagination.js';
import { escapeRegex, isId, str } from '../../utils/validators.js';
import Category from '../categories/category.model.js';
import { orderListFilter } from '../orders/buyer-order.controller.js';
import Order from '../orders/order.model.js';
import Product from '../products/product.model.js';
import Shop from '../shops/shop.model.js';
import User from '../users/user.model.js';

const groupBy = (Model, field) => Model.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }]);

// GET /api/admin/stats
export async function stats(_req, res) {
  const [users, products, orders, shops, delivered, recentOrders, pendingProducts, pendingCategories] =
    await Promise.all([
      groupBy(User, 'role'),
      groupBy(Product, 'status'),
      groupBy(Order, 'status'),
      groupBy(Shop, 'status'),
      Order.aggregate([
        { $match: { status: ORDER_STATUS.DELIVERED } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.find().sort('-createdAt').limit(8).populate('buyer', 'name').populate('shop', 'name slug').lean(),
      Product.find({ status: PRODUCT_STATUS.PENDING })
        .sort('createdAt')
        .limit(5)
        .populate('shop', 'name')
        .select('title images price shop createdAt')
        .lean(),
      Category.countDocuments({ status: CATEGORY_STATUS.PENDING }),
    ]);
  res.json({
    users: countsToMap(users),
    products: countsToMap(products),
    orders: countsToMap(orders),
    shops: countsToMap(shops),
    deliveredValue: delivered[0]?.total || 0,
    recentOrders,
    pendingProducts,
    pendingCategories,
  });
}

/* ------------------------------ Users ------------------------------ */

// GET /api/admin/users?q=&role=&page=
export async function listUsers(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = {};
  if (values(ROLES).includes(req.query.role)) filter.role = req.query.role;
  if (req.query.blocked === 'true') filter.isBlocked = true;
  const q = str(req.query.q, 80);
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: re }, { email: re }, { phone: re }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(limit).select('-cart -wishlist').lean(),
    User.countDocuments(filter),
  ]);
  const shops = await Shop.find({ owner: { $in: users.map((u) => u._id) } })
    .select('owner name slug status')
    .lean();
  const shopByOwner = Object.fromEntries(shops.map((s) => [String(s.owner), s]));
  res.json({
    users: users.map(({ tokenVersion, ...u }) => ({ ...u, shop: shopByOwner[String(u._id)] || null })),
    ...pageMeta(total, page, limit),
  });
}

// PATCH /api/admin/users/:id   { isBlocked?, role? }
export async function updateUser(req, res) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('user'));
  if (req.params.id === String(req.user._id))
    throw AppError.badRequest('You cannot change your own admin account here.');
  const user = await User.findById(req.params.id);
  if (!user) throw AppError.notFound(MESSAGES.notFound('User'));

  if (typeof req.body.isBlocked === 'boolean') {
    user.isBlocked = req.body.isBlocked;
    if (user.isBlocked) user.tokenVersion = (user.tokenVersion || 0) + 1; // sign them out everywhere now
    // Blocking a seller also hides their shop; unblocking restores it.
    await Shop.updateOne({ owner: user._id }, { status: user.isBlocked ? SHOP_STATUS.SUSPENDED : SHOP_STATUS.ACTIVE });
  }
  if (req.body.role !== undefined) {
    if (!values(ROLES).includes(req.body.role)) throw AppError.badRequest(MESSAGES.invalid('role'));
    if (req.body.role === ROLES.SELLER && !(await Shop.exists({ owner: user._id }))) {
      throw AppError.badRequest('This user has no shop yet. They become a seller by creating one.');
    }
    if (
      user.role === ROLES.ADMIN &&
      req.body.role !== ROLES.ADMIN &&
      (await User.countDocuments({ role: ROLES.ADMIN })) <= 1
    ) {
      throw AppError.badRequest('There must be at least one admin.');
    }
    user.role = req.body.role;
  }
  await user.save();
  res.json({ user, message: 'User updated.' });
}

/* ------------------------------ Shops ------------------------------ */

// GET /api/admin/shops?q=&status=&page=
export async function listShops(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = {};
  if (values(SHOP_STATUS).includes(req.query.status)) filter.status = req.query.status;
  const q = str(req.query.q, 80);
  if (q) filter.name = new RegExp(escapeRegex(q), 'i');
  const [shops, total] = await Promise.all([
    Shop.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name email phone')
      .select('-paymentAccounts')
      .lean(),
    Shop.countDocuments(filter),
  ]);
  const counts = await Product.aggregate([
    { $match: { shop: { $in: shops.map((s) => s._id) } } },
    { $group: { _id: '$shop', count: { $sum: 1 } } },
  ]);
  const byShop = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  res.json({
    shops: shops.map((s) => ({ ...s, productCount: byShop[String(s._id)] || 0 })),
    ...pageMeta(total, page, limit),
  });
}

// PATCH /api/admin/shops/:id   { status?, isVerified? }
export async function updateShop(req, res) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('shop'));
  const shop = await Shop.findById(req.params.id);
  if (!shop) throw AppError.notFound(MESSAGES.notFound('Shop'));
  if (values(SHOP_STATUS).includes(req.body.status)) shop.status = req.body.status;
  if (typeof req.body.isVerified === 'boolean') shop.isVerified = req.body.isVerified;
  await shop.save();
  res.json({ shop, message: 'Shop updated.' });
}

/* ------------------------------ Orders ------------------------------ */

// GET /api/admin/orders?status=&q=&page=
export async function listOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = orderListFilter(req.query);
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort('-createdAt')
      .skip(skip)
      .limit(limit)
      .populate('buyer', 'name phone')
      .populate('shop', 'name slug')
      .lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, ...pageMeta(total, page, limit) });
}
