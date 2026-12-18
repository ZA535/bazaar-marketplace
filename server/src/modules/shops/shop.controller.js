import { PRODUCT_STATUS, ROLES, SHOP_STATUS } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { escapeRegex, randomSuffix, slugify } from '../../utils/validators.js';
import Product from '../products/product.model.js';
import Review from '../reviews/review.model.js';
import { serializeUser } from '../users/user.serializer.js';
import Shop from './shop.model.js';
import { readShopInput } from './shop.validation.js';

async function assertNameFree(name, exceptId) {
  const clash = await Shop.findOne({
    name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    ...(exceptId ? { _id: { $ne: exceptId } } : {}),
  });
  if (clash) throw AppError.conflict('A shop with this name already exists. Please choose another name.');
}

// POST /api/shops   (any verified user without a shop)
export async function createShop(req, res) {
  if (await Shop.exists({ owner: req.user._id })) throw AppError.conflict('You already have a shop.');
  const data = readShopInput(req.body, req.user);
  await assertNameFree(data.name);
  const shop = await Shop.create({ ...data, owner: req.user._id, slug: `${slugify(data.name)}-${randomSuffix(4)}` });
  if (req.user.role === ROLES.BUYER) {
    req.user.role = ROLES.SELLER;
    await req.user.save();
  }
  res
    .status(201)
    .json({ shop, user: serializeUser(req.user, shop), message: 'Your shop is ready! Add your first product.' });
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

// GET /api/shops/:slug   (public shop page)
export async function getShop(req, res) {
  const shop = await Shop.findOne({ slug: String(req.params.slug) })
    .select('-paymentAccounts -phone -email -address')
    .populate('owner', 'name createdAt')
    .lean();
  if (!shop) throw AppError.notFound(MESSAGES.notFound('Shop'));
  const isOwner = req.user && String(req.user._id) === String(shop.owner._id);
  if (shop.status === SHOP_STATUS.SUSPENDED && !isOwner && req.user?.role !== ROLES.ADMIN) {
    throw AppError.notFound('This shop is currently unavailable.');
  }
  const [productCount, reviews] = await Promise.all([
    Product.countDocuments({ shop: shop._id, status: PRODUCT_STATUS.ACTIVE }),
    Review.find({ shop: shop._id })
      .sort('-createdAt')
      .limit(6)
      .populate('buyer', 'name')
      .populate('product', 'title slug')
      .lean(),
  ]);
  res.json({ shop, productCount, reviews });
}
