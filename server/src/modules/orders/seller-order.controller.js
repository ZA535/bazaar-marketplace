// Seller side: accept, ship (tracking number), deliver, cancel, confirm payments.
import {
  CANCELLED_BY,
  COURIERS,
  ORDER_ACTION,
  ORDER_STATUS,
  PAYMENT_STATUS,
  TIMELINE_EVENT,
} from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { countsToMap, pageMeta, paginate } from '../../utils/pagination.js';
import { isId, str } from '../../utils/validators.js';
import { orderListFilter } from './buyer-order.controller.js';
import Order from './order.model.js';
import { markDelivered, notifyOrder, restock } from './order.service.js';

// GET /api/seller/orders?status=&q=&page=
export async function sellerOrders(req, res) {
  const { page, limit, skip } = paginate(req.query, 20, 100);
  const filter = { ...orderListFilter(req.query), shop: req.shop._id };
  const [orders, total, counts] = await Promise.all([
    Order.find(filter).sort('-createdAt').skip(skip).limit(limit).populate('buyer', 'name phone').lean(),
    Order.countDocuments(filter),
    Order.aggregate([{ $match: { shop: req.shop._id } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  res.json({ orders, ...pageMeta(total, page, limit), counts: countsToMap(counts) });
}

/** Loads an order of the seller's own shop (never another shop's). */
async function sellerOrder(req) {
  if (!isId(req.params.id)) throw AppError.badRequest(MESSAGES.invalid('order'));
  const order = await Order.findOne({ _id: req.params.id, shop: req.shop._id });
  if (!order) throw AppError.notFound(MESSAGES.notFound('Order'));
  return order;
}

// PATCH /api/seller/orders/:id/accept
export async function sellerAccept(req, res) {
  const order = await sellerOrder(req);
  if (order.status !== ORDER_STATUS.PLACED) throw AppError.badRequest('Only new orders can be accepted.');
  order.status = ORDER_STATUS.ACCEPTED;
  order.addEvent(ORDER_STATUS.ACCEPTED, 'Seller accepted the order');
  await order.save();
  notifyOrder(order);
  res.json({ order, message: 'Order accepted. Pack it and add the tracking number when shipped.' });
}

// PATCH /api/seller/orders/:id/ship   { courier, trackingNumber }
export async function sellerShip(req, res) {
  const order = await sellerOrder(req);
  if (![ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED].includes(order.status))
    throw AppError.badRequest('This order cannot be shipped now.');
  const trackingNumber = str(req.body.trackingNumber, 60);
  const courier = COURIERS.includes(req.body.courier) ? req.body.courier : str(req.body.courier, 60);
  if (!/^[\w\- ]{3,60}$/.test(trackingNumber)) throw AppError.badRequest('Please add a valid tracking number.');
  if (order.status === ORDER_STATUS.PLACED) order.addEvent(ORDER_STATUS.ACCEPTED, 'Seller accepted the order');
  order.status = ORDER_STATUS.SHIPPED;
  order.tracking = { courier, trackingNumber, shippedAt: new Date() };
  order.addEvent(ORDER_STATUS.SHIPPED, `${courier ? `${courier} · ` : ''}Tracking #${trackingNumber}`);
  await order.save();
  notifyOrder(order);
  res.json({ order, message: 'Order marked as shipped.' });
}

// PATCH /api/seller/orders/:id/deliver
export async function sellerDeliver(req, res) {
  const order = await sellerOrder(req);
  if (order.status !== ORDER_STATUS.SHIPPED) throw AppError.badRequest('Only shipped orders can be marked delivered.');
  await markDelivered(order, false);
  res.json({ order, message: 'Order marked as delivered.' });
}

// PATCH /api/seller/orders/:id/cancel   { reason }
export async function sellerCancel(req, res) {
  const order = await sellerOrder(req);
  if (![ORDER_STATUS.PLACED, ORDER_STATUS.ACCEPTED].includes(order.status))
    throw AppError.badRequest('This order can no longer be cancelled.');
  const reason = str(req.body.reason, 300);
  if (!reason) throw AppError.badRequest('Please tell the buyer why you are cancelling.');
  order.status = ORDER_STATUS.CANCELLED;
  order.cancelledBy = CANCELLED_BY.SELLER;
  order.cancelReason = reason;
  order.addEvent(ORDER_STATUS.CANCELLED, `Seller cancelled: ${reason}`);
  await order.save();
  await restock(order);
  notifyOrder(order);
  res.json({ order, message: 'Order cancelled and stock restored.' });
}

// PATCH /api/seller/orders/:id/payment   { action: 'confirm' | 'reject', note }
export async function sellerPayment(req, res) {
  const order = await sellerOrder(req);
  if (order.status === ORDER_STATUS.CANCELLED) throw AppError.badRequest('This order is cancelled.');
  if (req.body.action === ORDER_ACTION.CONFIRM) {
    if (order.payment.status === PAYMENT_STATUS.PAID) throw AppError.badRequest('Payment is already confirmed.');
    order.payment.status = PAYMENT_STATUS.PAID;
    order.payment.paidAt = new Date();
    order.payment.note = '';
    order.addEvent(TIMELINE_EVENT.PAYMENT, 'Seller confirmed payment received');
  } else if (req.body.action === ORDER_ACTION.REJECT) {
    if (order.payment.status !== PAYMENT_STATUS.SUBMITTED)
      throw AppError.badRequest('There is no payment reference to reject.');
    order.payment.status = PAYMENT_STATUS.UNPAID;
    order.payment.note = str(req.body.note, 300) || 'Seller could not find this payment. Please check and resubmit.';
    order.addEvent(TIMELINE_EVENT.PAYMENT, `Seller could not verify payment: ${order.payment.note}`);
  } else {
    throw AppError.badRequest(MESSAGES.invalid('action'));
  }
  await order.save();
  notifyOrder(order);
  res.json({
    order,
    message: req.body.action === ORDER_ACTION.CONFIRM ? 'Payment confirmed.' : 'Buyer has been asked to resubmit.',
  });
}
