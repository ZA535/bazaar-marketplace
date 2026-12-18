// Orders: checkout (split per seller), buyer actions, seller actions, listings.
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import Shop from '../models/Shop.js';
import { emitToUser } from '../services/socket.js';
import { ORDER_STATUSES, PAYMENT_METHODS } from '../utils/constants.js';
import { AppError, escapeRegex, isId, normalizePhone, pageMeta, paginate, randomSuffix, str } from '../utils/helpers.js';

const methodLabel = (id) => PAYMENT_METHODS.find((m) => m.id === id)?.label || id;

function orderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `${ymd}-${randomSuffix(5).toUpperCase()}`;
}

function readAddress(a = {}) {
  const address = {
    fullName: str(a.fullName, 80),
    phone: normalizePhone(a.phone),
    address: str(a.address, 300),
    city: str(a.city, 60),
  };
  if (!address.fullName) throw new AppError('Please enter the receiver name.', 400);
  if (!address.phone) throw new AppError('Please enter a valid phone number, e.g. 03001234567.', 400);
  if (address.address.length < 8) throw new AppError('Please enter the full delivery address.', 400);
  if (!address.city) throw new AppError('Please enter your city.', 400);
  return address;
}

function notify(order, event = 'order:updated') {
  const payload = { orderId: String(order._id), orderNumber: order.orderNumber, status: order.status };
  emitToUser(order.buyer?._id || order.buyer, event, payload);
  emitToUser(order.seller?._id || order.seller, event, payload);
}

async function restock(order) {
  await Promise.all(
    order.items.map((i) =>
      Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, soldCount: -i.quantity } })
    )
  );
}

// POST /api/orders/checkout   { shippingAddress, payments: { [shopId]: { method, transactionId } }, itemIds?, note? }
export async function checkout(req, res) {
  const shippingAddress = readAddress(req.body.shippingAddress);
  const payments = req.body.payments && typeof req.body.payments === 'object' ? req.body.payments : {};
  const onlyIds = Array.isArray(req.body.itemIds) ? req.body.itemIds.map(String) : null;

  await req.user.populate({
    path: 'cart.product',
    populate: { path: 'shop', select: 'name owner status paymentMethods shippingFee' },
  });
  const cartItems = req.user.cart.filter((i) => i.product && (!onlyIds || onlyIds.includes(String(i._id))));
  if (!cartItems.length) throw new AppError('Your cart is empty.', 400);

  // Validate every line and group by shop.
  const groups = new Map();
  for (const item of cartItems) {
    const p = item.product;
    if (p.status !== 'active' || p.shop?.status !== 'active') {
      throw new AppError(`"${p.title}" is no longer available. Please remove it from your cart.`, 400);
    }
    if (String(p.seller) === String(req.user._id)) throw new AppError('You cannot buy your own product.', 400);
    if (item.quantity > p.stock) {
      throw new AppError(p.stock ? `Only ${p.stock} left of "${p.title}".` : `"${p.title}" is out of stock.`, 400);
    }
    for (const opt of p.options || []) {
      const pick = item.selectedOptions.find((o) => o.name === opt.name);
      if (!pick || !opt.values.includes(pick.value)) {
        throw new AppError(`Please re-select options for "${p.title}" (the seller changed them).`, 400);
      }
    }
    const key = String(p.shop._id);
    if (!groups.has(key)) groups.set(key, { shop: p.shop, items: [] });
    groups.get(key).items.push(item);
  }

  for (const [shopId, group] of groups) {
    const method = payments[shopId]?.method || 'cod';
    if (!group.shop.paymentMethods.includes(method)) {
      throw new AppError(`${group.shop.name} does not accept ${methodLabel(method)}. Please choose another option.`, 400);
    }
  }

  // Reserve stock atomically, rolling back if any line fails.
  const reserved = [];
  const created = [];
  try {
    for (const item of cartItems) {
      const r = await Product.updateOne(
        { _id: item.product._id, status: 'active', stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } }
      );
      if (r.modifiedCount !== 1) {
        throw new AppError(`"${item.product.title}" just sold out. Please update your cart.`, 409);
      }
      reserved.push(item);
    }

    for (const [shopId, group] of groups) {
      const method = payments[shopId]?.method || 'cod';
      const transactionId = method === 'cod' ? '' : str(payments[shopId]?.transactionId, 60);
      const items = group.items.map((i) => ({
        product: i.product._id,
        title: i.product.title,
        slug: i.product.slug,
        image: i.product.images[0],
        price: i.product.effectivePrice,
        quantity: i.quantity,
        selectedOptions: i.selectedOptions,
        subtotal: i.product.effectivePrice * i.quantity,
      }));
      const itemsTotal = items.reduce((s, i) => s + i.subtotal, 0);
      const shippingFee = group.shop.shippingFee || 0;
      const order = new Order({
        orderNumber: orderNumber(),
        buyer: req.user._id,
        seller: group.shop.owner,
        shop: group.shop._id,
        items,
        itemsTotal,
        shippingFee,
        total: itemsTotal + shippingFee,
        shippingAddress,
        buyerNote: str(req.body.note, 500),
        paymentMethod: method,
        payment: { status: transactionId ? 'submitted' : 'unpaid', transactionId },
      });
      order.addEvent('placed', `Order placed · ${methodLabel(method)}`);
      if (transactionId) order.addEvent('payment', `Buyer submitted payment reference ${transactionId}`);
      await order.save();
      created.push(order);
    }
  } catch (err) {
    await Promise.all(
      reserved.map((i) =>
        Product.updateOne({ _id: i.product._id }, { $inc: { stock: i.quantity, soldCount: -i.quantity } })
      )
    );
    await Promise.all(created.map((o) => o.deleteOne()));
    throw err;
  }

  const boughtIds = new Set(cartItems.map((i) => String(i._id)));
  req.user.cart = req.user.cart.filter((i) => !boughtIds.has(String(i._id)));
  req.user.savedAddress = shippingAddress;
  await req.user.save();

  created.forEach((o) => notify(o, 'order:new'));
  res.status(201).json({
    message: created.length > 1 ? `${created.length} orders placed (one per seller).` : 'Order placed successfully.',
    orders: created.map((o) => ({ _id: o._id, orderNumber: o.orderNumber, total: o.total, paymentMethod: o.paymentMethod })),
    cartCount: req.user.cart.reduce((s, i) => s + i.quantity, 0),
  });
}

function listFilter(query) {
  const filter = {};
  if (ORDER_STATUSES.includes(query.status)) filter.status = query.status;
  if (query.q) filter.orderNumber = new RegExp(escapeRegex(String(query.q).trim().slice(0, 30)), 'i');
  return filter;
}

// GET /api/orders   (buyer's own)
export async function myOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, 10, 50);
  const filter = { ...listFilter(req.query), buyer: req.user._id };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('shop', 'name slug logo').lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, ...pageMeta(total, page, limit) });
}

// GET /api/orders/:id   (buyer, the selling shop owner, or admin)
export async function getOrder(req, res) {
  if (!isId(req.params.id)) throw new AppError('Invalid order.', 400);
  const order = await Order.findById(req.params.id)
    .populate('shop', 'name slug logo phone city paymentMethods paymentAccounts owner')
    .populate('buyer', 'name email phone')
    .lean();
  if (!order) throw new AppError('Order not found.', 404);

  const me = String(req.user._id);
  const viewAs =
    String(order.buyer._id) === me ? 'buyer' : String(order.seller) === me ? 'seller' : req.user.role === 'admin' ? 'admin' : null;
  if (!viewAs) throw new AppError('Order not found.', 404);

  let reviewedProductIds = [];
  if (viewAs === 'buyer' && order.status === 'delivered') {
    reviewedProductIds = (await Review.find({ order: order._id }).distinct('product')).map(String);
  }
  res.json({ order, viewAs, reviewedProductIds });
}

// PATCH /api/orders/:id/cancel   (buyer, only before the seller accepts)
export async function buyerCancel(req, res) {
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.status !== 'placed') {
    throw new AppError('This order can no longer be cancelled. Please message the seller.', 400);
  }
  order.status = 'cancelled';
  order.cancelledBy = 'buyer';
  order.cancelReason = str(req.body.reason, 300) || 'Cancelled by buyer';
  order.addEvent('cancelled', order.cancelReason);
  await order.save();
  await restock(order);
  notify(order);
  res.json({ order, message: 'Order cancelled.' });
}

// PATCH /api/orders/:id/payment   { transactionId }  (buyer paid via JazzCash/EasyPaisa/Bank)
export async function submitPayment(req, res) {
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.paymentMethod === 'cod') throw new AppError('This is a Cash on Delivery order.', 400);
  if (order.status === 'cancelled') throw new AppError('This order is cancelled.', 400);
  if (order.payment.status === 'paid') throw new AppError('Payment is already confirmed.', 400);
  const transactionId = str(req.body.transactionId, 60);
  if (transactionId.length < 4) throw new AppError('Enter the transaction ID / reference from your payment.', 400);
  order.payment.status = 'submitted';
  order.payment.transactionId = transactionId;
  order.payment.note = '';
  order.addEvent('payment', `Buyer submitted payment reference ${transactionId}`);
  await order.save();
  notify(order);
  res.json({ order, message: 'Payment reference sent to the seller for confirmation.' });
}

async function markDelivered(order, by) {
  order.status = 'delivered';
  order.deliveredAt = new Date();
  if (order.paymentMethod === 'cod' && order.payment.status !== 'paid') {
    order.payment.status = 'paid';
    order.payment.paidAt = new Date();
  }
  order.addEvent('delivered', by === 'buyer' ? 'Buyer confirmed delivery' : 'Seller marked as delivered');
  await order.save();
  await Shop.updateOne({ _id: order.shop }, { $inc: { totalSales: 1 } });
  notify(order);
}

// PATCH /api/orders/:id/received   (buyer confirms delivery)
export async function buyerReceived(req, res) {
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.status !== 'shipped') throw new AppError('You can confirm delivery once the order is shipped.', 400);
  await markDelivered(order, 'buyer');
  res.json({ order, message: 'Thanks! You can now review your order.' });
}

// ---------- Seller ----------

// GET /api/seller/orders?status=&q=&page=
export async function sellerOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const filter = { ...listFilter(req.query), shop: req.shop._id };
  const [orders, total, counts] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('buyer', 'name phone').lean(),
    Order.countDocuments(filter),
    Order.aggregate([{ $match: { shop: req.shop._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({ orders, ...pageMeta(total, page, limit), counts: Object.fromEntries(counts.map((c) => [c._id, c.count])) });
}

async function sellerOrder(req) {
  if (!isId(req.params.id)) throw new AppError('Invalid order.', 400);
  const order = await Order.findOne({ _id: req.params.id, shop: req.shop._id });
  if (!order) throw new AppError('Order not found.', 404);
  return order;
}

// PATCH /api/seller/orders/:id/accept
export async function sellerAccept(req, res) {
  const order = await sellerOrder(req);
  if (order.status !== 'placed') throw new AppError('Only new orders can be accepted.', 400);
  order.status = 'accepted';
  order.addEvent('accepted', 'Seller accepted the order');
  await order.save();
  notify(order);
  res.json({ order, message: 'Order accepted. Pack it and add the tracking number when shipped.' });
}

// PATCH /api/seller/orders/:id/ship   { courier, trackingNumber }
export async function sellerShip(req, res) {
  const order = await sellerOrder(req);
  if (!['placed', 'accepted'].includes(order.status)) throw new AppError('This order cannot be shipped now.', 400);
  const trackingNumber = str(req.body.trackingNumber, 60);
  const courier = str(req.body.courier, 60);
  if (!trackingNumber) throw new AppError('Please add the tracking number.', 400);
  if (order.status === 'placed') order.addEvent('accepted', 'Seller accepted the order');
  order.status = 'shipped';
  order.tracking = { courier, trackingNumber, shippedAt: new Date() };
  order.addEvent('shipped', `${courier ? `${courier} · ` : ''}Tracking #${trackingNumber}`);
  await order.save();
  notify(order);
  res.json({ order, message: 'Order marked as shipped.' });
}

// PATCH /api/seller/orders/:id/deliver
export async function sellerDeliver(req, res) {
  const order = await sellerOrder(req);
  if (order.status !== 'shipped') throw new AppError('Only shipped orders can be marked delivered.', 400);
  await markDelivered(order, 'seller');
  res.json({ order, message: 'Order marked as delivered.' });
}

// PATCH /api/seller/orders/:id/cancel   { reason }
export async function sellerCancel(req, res) {
  const order = await sellerOrder(req);
  if (!['placed', 'accepted'].includes(order.status)) throw new AppError('This order can no longer be cancelled.', 400);
  const reason = str(req.body.reason, 300);
  if (!reason) throw new AppError('Please tell the buyer why you are cancelling.', 400);
  order.status = 'cancelled';
  order.cancelledBy = 'seller';
  order.cancelReason = reason;
  order.addEvent('cancelled', `Seller cancelled: ${reason}`);
  await order.save();
  await restock(order);
  notify(order);
  res.json({ order, message: 'Order cancelled and stock restored.' });
}

// PATCH /api/seller/orders/:id/payment   { action: 'confirm' | 'reject', note }
export async function sellerPayment(req, res) {
  const order = await sellerOrder(req);
  if (order.status === 'cancelled') throw new AppError('This order is cancelled.', 400);
  if (req.body.action === 'confirm') {
    if (order.payment.status === 'paid') throw new AppError('Payment is already confirmed.', 400);
    order.payment.status = 'paid';
    order.payment.paidAt = new Date();
    order.payment.note = '';
    order.addEvent('payment', 'Seller confirmed payment received');
  } else if (req.body.action === 'reject') {
    if (order.payment.status !== 'submitted') throw new AppError('There is no payment reference to reject.', 400);
    order.payment.status = 'unpaid';
    order.payment.note = str(req.body.note, 300) || 'Seller could not find this payment. Please check and resubmit.';
    order.addEvent('payment', `Seller could not verify payment: ${order.payment.note}`);
  } else {
    throw new AppError('Unknown action.', 400);
  }
  await order.save();
  notify(order);
  res.json({ order, message: req.body.action === 'confirm' ? 'Payment confirmed.' : 'Buyer has been asked to resubmit.' });
}

// ---------- Admin ----------

// GET /api/admin/orders?status=&q=&page=
export async function adminOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, 25, 100);
  const filter = listFilter(req.query);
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
