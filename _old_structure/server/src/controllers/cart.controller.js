// Cart and wishlist for logged-in users.
import Product from '../models/Product.js';
import { AppError, isId } from '../utils/helpers.js';

const cartCount = (user) => user.cart.reduce((sum, i) => sum + i.quantity, 0);

const sameOptions = (a = [], b = []) =>
  a.length === b.length && a.every((o) => b.some((p) => p.name === o.name && p.value === o.value));

/** Validates chosen options against the product's options. */
function readOptions(product, selected) {
  const chosen = Array.isArray(selected) ? selected : [];
  return (product.options || []).map((opt) => {
    const pick = chosen.find((c) => c?.name === opt.name);
    if (!pick || !opt.values.includes(pick.value)) {
      throw new AppError(`Please select ${opt.name}.`, 400);
    }
    return { name: opt.name, value: pick.value };
  });
}

async function loadBuyable(productId, user) {
  if (!isId(productId)) throw new AppError('Invalid product.', 400);
  const product = await Product.findById(productId).populate('shop', 'status');
  if (!product || product.status !== 'active' || product.shop?.status !== 'active') {
    throw new AppError('This product is not available right now.', 400);
  }
  if (String(product.seller) === String(user._id)) throw new AppError('You cannot buy your own product.', 400);
  return product;
}

// GET /api/cart
export async function getCart(req, res) {
  await req.user.populate({
    path: 'cart.product',
    select: 'title slug images price discountPrice effectivePrice stock status options seller shop',
    populate: {
      path: 'shop',
      select: 'name slug logo city status shippingFee paymentMethods paymentAccounts',
    },
  });

  // Drop items whose product was deleted.
  const before = req.user.cart.length;
  req.user.cart = req.user.cart.filter((i) => i.product);
  if (req.user.cart.length !== before) await req.user.save();

  const items = req.user.cart.map((item) => {
    const p = item.product;
    let issue = '';
    if (p.status !== 'active' || p.shop?.status !== 'active') issue = 'No longer available';
    else if (p.stock < 1) issue = 'Out of stock';
    else if (item.quantity > p.stock) issue = `Only ${p.stock} left in stock`;
    return {
      _id: item._id,
      product: p,
      quantity: item.quantity,
      selectedOptions: item.selectedOptions,
      issue,
    };
  });
  res.json({ items, cartCount: cartCount(req.user) });
}

// POST /api/cart   { productId, quantity, selectedOptions }
export async function addToCart(req, res) {
  const product = await loadBuyable(req.body.productId, req.user);
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
  const selectedOptions = readOptions(product, req.body.selectedOptions);
  if (product.stock < 1) throw new AppError('This product is out of stock.', 400);

  const existing = req.user.cart.find(
    (i) => String(i.product) === String(product._id) && sameOptions(i.selectedOptions, selectedOptions)
  );
  if (existing) existing.quantity = Math.min(product.stock, existing.quantity + quantity);
  else req.user.cart.push({ product: product._id, quantity: Math.min(product.stock, quantity), selectedOptions });
  await req.user.save();
  res.json({ cartCount: cartCount(req.user), message: 'Added to cart.' });
}

// PATCH /api/cart/:itemId   { quantity }
export async function updateCartItem(req, res) {
  const item = req.user.cart.id(req.params.itemId);
  if (!item) throw new AppError('Item not found in your cart.', 404);
  const product = await Product.findById(item.product).select('stock');
  const quantity = Math.max(1, parseInt(req.body.quantity, 10) || 1);
  item.quantity = product ? Math.min(Math.max(product.stock, 1), quantity) : quantity;
  await req.user.save();
  res.json({ cartCount: cartCount(req.user), quantity: item.quantity });
}

// DELETE /api/cart/:itemId
export async function removeCartItem(req, res) {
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
    select: 'title slug images price discountPrice effectivePrice stock status rating location shop',
    populate: { path: 'shop', select: 'name slug' },
  });
  const products = req.user.wishlist.filter(Boolean);
  res.json({ products, wishlist: products.map((p) => String(p._id)) });
}

// POST /api/wishlist/:productId   (toggle)
export async function toggleWishlist(req, res) {
  const { productId } = req.params;
  if (!isId(productId)) throw new AppError('Invalid product.', 400);
  const has = req.user.wishlist.some((id) => String(id) === productId);
  if (has) {
    req.user.wishlist.pull(productId);
  } else {
    if (!(await Product.exists({ _id: productId }))) throw new AppError('Product not found.', 404);
    req.user.wishlist.addToSet(productId);
  }
  await req.user.save();
  res.json({
    added: !has,
    wishlist: req.user.wishlist.map(String),
    message: has ? 'Removed from wishlist.' : 'Saved to wishlist.',
  });
}
