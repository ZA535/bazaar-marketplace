// Buyer side: checkout (one order per seller), my orders, cancel, pay, confirm delivery.
import {
  CANCELLED_BY,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PRODUCT_STATUS,
  ROLES,
  SHOP_STATUS,
  SOCKET_EVENT,
  TIMELINE_EVENT,
  paymentLabel,
  values,
} from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { pageMeta, paginate } from '../../utils/pagination.js';
import { escapeRegex, isId, str } from '../../utils/validators.js';
import Product from '../products/product.model.js';
import Review from '../reviews/review.model.js';
import Order from './order.model.js';
import { markDelivered, newOrderNumber, notifyOrder, readAddress, restock } from './order.service.js';

/** Validates every cart line and groups them by shop. */
function groupCartByShop(cartItems, buyerId) {
  const groups = new Map();
  for (const item of cartItems) {
    const p = item.product;
    if (p.status !== PRODUCT_STATUS.ACTIVE || p.shop?.status !== SHOP_STATUS.ACTIVE) {
      throw AppError.badRequest(`"${p.title}" is no longer available. Please remove it from your cart.`);
    }
    if (String(p.seller) === String(buyerId)) throw AppError.badRequest('You cannot buy your own product.');
    if (item.quantity > p.stock)
      throw AppError.badRequest(p.stock ? `Only ${p.stock} left of "${p.title}".` : `"${p.title}" is out of stock.`);
    for (const opt of p.options || []) {
      const pick = item.selectedOptions.find((o) => o.name === opt.name);
      if (!pick || !opt.values.includes(pick.value))
        throw AppError.badRequest(`Please re-select options for "${p.title}" (the seller changed them).`);
    }
    const key = String(p.shop._id);
    if (!groups.has(key)) groups.set(key, { shop: p.shop, items: [] });
    groups.get(key).items.push(item);
  }
  return groups;
}

// POST /api/orders/checkout   { shippingAddress, payments: { [shopId]: { method, transactionId } }, itemIds?, note? }
export async function checkout(req, res) {
  const shippingAddress = readAddress(req.body.shippingAddress);
  const payments = req.body.payments && typeof req.body.payments === 'object' ? req.body.payments : {};
  const onlyIds = Array.isArray(req.body.itemIds) ? req.body.itemIds.filter(isId) : null;

  await req.user.populate({
    path: 'cart.product',
    populate: { path: 'shop', select: 'name owner status paymentMethods shippingFee' },
  });
  const cartItems = req.user.cart.filter((i) => i.product && (!onlyIds || onlyIds.includes(String(i._id))));
  if (!cartItems.length) throw AppError.badRequest('Your cart is empty.');

  const groups = groupCartByShop(cartItems, req.user._id);
  const methodFor = (shopId) =>
    values(PAYMENT_METHOD).includes(payments[shopId]?.method) ? payments[shopId].method : PAYMENT_METHOD.COD;
  for (const [shopId, group] of groups) {
    const method = methodFor(shopId);
    if (!group.shop.paymentMethods.includes(method)) {
      throw AppError.badRequest(
        `${group.shop.name} does not accept ${paymentLabel(method)}. Please choose another option.`
      );
    }
  }

  // Reserve stock atomically (prices always come from the database, never the client).
  const reserved = [];
  const created = [];
  try {
    for (const item of cartItems) {
      const r = await Product.updateOne(
        { _id: item.product._id, status: PRODUCT_STATUS.ACTIVE, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } }
      );
      if (r.modifiedCount !== 1)
        throw AppError.conflict(`"${item.product.title}" just sold out. Please update your cart.`);
      reserved.push(item);
    }

    for (const [shopId, group] of groups) {
      const method = methodFor(shopId);
      const transactionId = method === PAYMENT_METHOD.COD ? '' : str(payments[shopId]?.transactionId, 60);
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
        orderNumber: newOrderNumber(),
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
        payment: { status: transactionId ? PAYMENT_STATUS.SUBMITTED : PAYMENT_STATUS.UNPAID, transactionId },
      });
      order.addEvent(ORDER_STATUS.PLACED, `Order placed · ${paymentLabel(method)}`);
      if (transactionId) order.addEvent(TIMELINE_EVENT.PAYMENT, `Buyer submitted payment reference ${transactionId}`);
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

  created.forEach((o) => notifyOrder(o, SOCKET_EVENT.ORDER_NEW));
  res.status(201).json({
    message: created.length > 1 ? `${created.length} orders placed (one per seller).` : 'Order placed successfully.',
    orders: created.map((o) => ({
      _id: o._id,
      orderNumber: o.orderNumber,
      total: o.total,
      paymentMethod: o.paymentMethod,
    })),
    cartCount: req.user.cart.reduce((s, i) => s + i.quantity, 0),
  });
}

/** ?status= and ?q= filters shared by order lists. */
export function orderListFilter(query) {
  const filter = {};
  if (values(ORDER_STATUS).includes(query.status)) filter.status = query.status;
  const q = str(query.q, 30);
  if (q) filter.orderNumber = new RegExp(escapeRegex(q), 'i');
  return filter;
}

// GET /api/orders   (buyer's own)
export async function myOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, 10, 50);
  const filter = { ...orderListFilter(req.query), buyer: req.user._id };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('shop', 'name slug logo').lean(),
    Order.countDocuments(filter),
  ]);
  res.json({ orders, ...pageMeta(total, page, limit) });
}

// GET /api/orders/:id   (the buyer, the selling shop owner, or an admin)
export async function getOrder(req, res) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('order'));
  const order = await Order.findById(req.params.id)
    .populate('shop', 'name slug logo phone city paymentMethods paymentAccounts')
    .populate('buyer', 'name email phone')
    .lean();
  if (!order) throw AppError.notFound(MESSAGES.notFound('Order'));

  const me = String(req.user._id);
  const viewAs =
    String(order.buyer._id) === me
      ? ROLES.BUYER
      : String(order.seller) === me
        ? ROLES.SELLER
        : req.user.role === ROLES.ADMIN
          ? ROLES.ADMIN
          : null;
  if (!viewAs) throw AppError.notFound(MESSAGES.notFound('Order')); // don't reveal that it exists

  let reviewedProductIds = [];
  if (viewAs === ROLES.BUYER && order.status === ORDER_STATUS.DELIVERED) {
    reviewedProductIds = (await Review.find({ order: order._id }).distinct('product')).map(String);
  }
  res.json({ order, viewAs, reviewedProductIds });
}

async function buyerOrder(req) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('order'));
  const order = await Order.findOne({ _id: req.params.id, buyer: req.user._id });
  if (!order) throw AppError.notFound(MESSAGES.notFound('Order'));
  return order;
}

// PATCH /api/orders/:id/cancel   (only before the seller accepts)
export async function buyerCancel(req, res) {
  const order = await buyerOrder(req);
  if (order.status !== ORDER_STATUS.PLACED)
    throw AppError.badRequest('This order can no longer be cancelled. Please message the seller.');
  order.status = ORDER_STATUS.CANCELLED;
  order.cancelledBy = CANCELLED_BY.BUYER;
  order.cancelReason = str(req.body.reason, 300) || 'Cancelled by buyer';
  order.addEvent(ORDER_STATUS.CANCELLED, order.cancelReason);
  await order.save();
  await restock(order);
  notifyOrder(order);
  res.json({ order, message: 'Order cancelled.' });
}

// PATCH /api/orders/:id/payment   { transactionId }   (paid via JazzCash / EasyPaisa / bank)
export async function submitPayment(req, res) {
  const order = await buyerOrder(req);
  if (order.paymentMethod === PAYMENT_METHOD.COD) throw AppError.badRequest('This is a Cash on Delivery order.');
  if (order.status === ORDER_STATUS.CANCELLED) throw AppError.badRequest('This order is cancelled.');
  if (order.payment.status === PAYMENT_STATUS.PAID) throw AppError.badRequest('Payment is already confirmed.');
  const transactionId = str(req.body.transactionId, 60);
  if (!/^[\w-]{4,60}$/.test(transactionId))
    throw AppError.badRequest('Enter the transaction ID / reference from your payment.');
  order.payment.status = PAYMENT_STATUS.SUBMITTED;
  order.payment.transactionId = transactionId;
  order.payment.note = '';
  order.addEvent(TIMELINE_EVENT.PAYMENT, `Buyer submitted payment reference ${transactionId}`);
  await order.save();
  notifyOrder(order);
  res.json({ order, message: 'Payment reference sent to the seller for confirmation.' });
}

// PATCH /api/orders/:id/received
export async function buyerReceived(req, res) {
  const order = await buyerOrder(req);
  if (order.status !== ORDER_STATUS.SHIPPED)
    throw AppError.badRequest('You can confirm delivery once the order is shipped.');
  await markDelivered(order, true);
  res.json({ order, message: 'Thanks! You can now review your order.' });
}
