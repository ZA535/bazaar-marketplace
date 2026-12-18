// Cart and wishlist for logged-in users.
import { PRODUCT_STATUS, SHOP_STATUS } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { isId, str } from '../../utils/validators.js';
import Product from '../products/product.model.js';

const MAX_QTY = 99;
const cartCount = (user) => user.cart.reduce((sum, i) => sum + i.quantity, 0);
const readQty = (value) => Math.min(MAX_QTY, Math.max(1, parseInt(value, 10) || 1));

const sameOptions = (a = [], b = []) =>
  a.length === b.length && a.every((o) => b.some((p) => p.name === o.name && p.value === o.value));

/** Validates the chosen options against the product's options. */
function readOptions(product, selected) {
  const chosen = Array.isArray(selected) ? selected : [];
  return (product.options || []).map((opt) => {
    const pick = chosen.find((c) => c?.name === opt.name);
    const value = str(pick?.value, 40);
    if (!value || !opt.values.includes(value)) throw AppError.badRequest(`Please select ${opt.name}.`);
    return { name: opt.name, value };
  });
}

async function loadBuyable(productId, user) {
  if (!isId(productId)) throw AppError.badRequest(MESSAGES.invalid('product'));
  const product = await Product.findById(productId).populate('shop', 'status');
  if (!product || product.status !== PRODUCT_STATUS.ACTIVE || product.shop?.status !== SHOP_STATUS.ACTIVE) {
    throw AppError.badRequest('This product is not available right now.');
  }
  if (String(product.seller) === String(user._id)) throw AppError.badRequest('You cannot buy your own product.');
  return product;
}

/** Why a cart line cannot be bought right now ('' when fine). */
export function cartIssue(item) {
  const p = item.product;
  if (p.status !== PRODUCT_STATUS.ACTIVE || p.shop?.status !== SHOP_STATUS.ACTIVE) return 'No longer available';
  if (p.stock < 1) return 'Out of stock';
  if (item.quantity > p.stock) return `Only ${p.stock} left in stock`;
  return '';
}

// GET /api/cart
export async function getCart(req, res) {
  await req.user.populate({
    path: 'cart.product',
    select: 'title slug images price discountPrice effectivePrice stock status options seller shop',
    populate: { path: 'shop', select: 'name slug logo city status shippingFee paymentMethods paymentAccounts' },
  });

  // Drop lines whose product was deleted.
  const before = req.user.cart.length;
  req.user.cart = req.user.cart.filter((i) => i.product);
  if (req.user.cart.length !== before) await req.user.save();

  const items = req.user.cart.map((item) => ({
    _id: item._id,
    product: item.product,
    quantity: item.quantity,
    selectedOptions: item.selectedOptions,
    issue: cartIssue(item),
  }));
  res.json({ items, cartCount: cartCount(req.user) });
}

// POST /api/cart   { productId, quantity, selectedOptions }
export async function addToCart(req, res) {
  const product = await loadBuyable(req.body.productId, req.user);
  const quantity = readQty(req.body.quantity);
  const selectedOptions = readOptions(product, req.body.selectedOptions);
  if (product.stock < 1) throw AppError.badRequest('This product is out of stock.');

  const existing = req.user.cart.find(
    (i) => String(i.product) === String(product._id) && sameOptions(i.selectedOptions, selectedOptions)
  );
  if (existing) existing.quantity = Math.min(product.stock, MAX_QTY, existing.quantity + quantity);
  else req.user.cart.push({ product: product._id, quantity: Math.min(product.stock, quantity), selectedOptions });
  await req.user.save();
  res.json({ cartCount: cartCount(req.user), message: 'Added to cart.' });
}

// PATCH /api/cart/:itemId   { quantity }
export async function updateCartItem(req, res) {
  const item = isId(req.params.itemId) ? req.user.cart.id(req.params.itemId) : null;
  if (!item) throw AppError.notFound('Item not found in your cart.');
  const product = await Product.findById(item.product).select('stock');
  const quantity = readQty(req.body.quantity);
  item.quantity = product ? Math.min(Math.max(product.stock, 1), quantity) : quantity;
  await req.user.save();
  res.json({ cartCount: cartCount(req.user), quantity: item.quantity });
}

// DELETE /api/cart/:itemId
export async function removeCartItem(req, res) {
  if (!isId(req.params.itemId)) throw AppError.badRequest(MESSAGES.invalid('item'));
  req.user.cart.pull({ _id: req.params.itemId });
  await req.user.save();
  res.json({ cartCount: cartCount(req.user) });
}

// DELETE /api/cart
export async function clearCart(req, res) {
  req.user.cart = [];
  await req.user.save();
  res.json({ cartCount: 0 });
}

// GET /api/wishlist
export async function getWishlist(req, res) {
  await req.user.populate({
    path: 'wishlist',
    select:
      'title slug images price discountPrice effectivePrice stock status rating location shop condition soldCount',
    populate: { path: 'shop', select: 'name slug' },
  });
  // Hidden products stay saved but are not shown.
  const products = req.user.wishlist.filter((p) => p && p.status === PRODUCT_STATUS.ACTIVE);
  res.json({ products, wishlist: req.user.wishlist.filter(Boolean).map((p) => String(p._id)) });
}

// POST /api/wishlist/:productId   (toggle)
export async function toggleWishlist(req, res) {
  const { productId } = req.params;
  if (!isId(productId)) throw AppError.badRequest(MESSAGES.invalid('product'));
  const has = req.user.wishlist.some((id) => String(id) === productId);
  if (has) {
    req.user.wishlist.pull(productId);
  } else {
    if (!(await Product.exists({ _id: productId, status: PRODUCT_STATUS.ACTIVE })))
      throw AppError.notFound(MESSAGES.notFound('Product'));
    req.user.wishlist.addToSet(productId);
  }
  await req.user.save();
  res.json({
    added: !has,
    wishlist: req.user.wishlist.map(String),
    message: has ? 'Removed from wishlist.' : 'Saved to wishlist.',
  });
}
