import { ORDER_STATUS, PAYMENT_METHOD, PAYMENT_STATUS, SOCKET_EVENT } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { emitToUser } from '../../realtime/socket.js';
import { AppError } from '../../utils/AppError.js';
import { normalizePhone, randomSuffix, str } from '../../utils/validators.js';
import Product from '../products/product.model.js';
import Shop from '../shops/shop.model.js';

/** e.g. 261218-K7Q2M */
export function newOrderNumber() {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `${ymd}-${randomSuffix(5).toUpperCase()}`;
}

export function readAddress(a) {
  const src = a && typeof a === 'object' ? a : {};
  const address = {
    fullName: str(src.fullName, 80),
    phone: normalizePhone(src.phone),
    address: str(src.address, 300),
    city: str(src.city, 60),
  };
  if (address.fullName.length < 2) throw AppError.badRequest('Please enter the receiver name.');
  if (!address.phone) throw AppError.badRequest(MESSAGES.PHONE_INVALID);
  if (address.address.length < 8) throw AppError.badRequest('Please enter the full delivery address.');
  if (!address.city) throw AppError.badRequest('Please enter your city.');
  return address;
}

/** Tells the buyer and the seller (all their open tabs) that an order changed. */
export function notifyOrder(order, event = SOCKET_EVENT.ORDER_UPDATED) {
  const payload = { orderId: String(order._id), orderNumber: order.orderNumber, status: order.status };
  emitToUser(order.buyer?._id || order.buyer, event, payload);
  emitToUser(order.seller?._id || order.seller, event, payload);
}

/** Puts stock back when an order is cancelled. */
export function restock(order) {
  return Promise.all(
    order.items.map((i) =>
      Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity, soldCount: -i.quantity } })
    )
  );
}

export async function markDelivered(order, byBuyer) {
  order.status = ORDER_STATUS.DELIVERED;
  order.deliveredAt = new Date();
  if (order.paymentMethod === PAYMENT_METHOD.COD && order.payment.status !== PAYMENT_STATUS.PAID) {
    order.payment.status = PAYMENT_STATUS.PAID;
    order.payment.paidAt = new Date();
  }
  order.addEvent(ORDER_STATUS.DELIVERED, byBuyer ? 'Buyer confirmed delivery' : 'Seller marked as delivered');
  await order.save();
  await Shop.updateOne({ _id: order.shop }, { $inc: { totalSales: 1 } });
  notifyOrder(order);
}
