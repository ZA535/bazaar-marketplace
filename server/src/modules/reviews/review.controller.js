import { ORDER_STATUS } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { isId, str } from '../../utils/validators.js';
import Order from '../orders/order.model.js';
import { recalcProductRating, recalcShopRating } from './rating.service.js';
import Review from './review.model.js';

const stars = (value, label) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw AppError.badRequest(`Please give ${label} from 1 to 5 stars.`);
  return n;
};

// POST /api/reviews   { orderId, productId, rating, sellerRating, comment }
// Only the buyer of a delivered order can review, once per product per order.
export async function createReview(req, res) {
  const { orderId, productId } = req.body;
  if (!isId(orderId) || !isId(productId)) throw AppError.badRequest(MESSAGES.invalid('order or product'));
  const order = await Order.findOne({ _id: orderId, buyer: req.user._id });
  if (!order) throw AppError.notFound(MESSAGES.notFound('Order'));
  if (order.status !== ORDER_STATUS.DELIVERED)
    throw AppError.badRequest('You can review once your order is delivered.');
  if (!order.items.some((i) => String(i.product) === productId))
    throw AppError.badRequest('This product is not part of the order.');
  if (await Review.exists({ order: order._id, product: productId }))
    throw AppError.conflict('You have already reviewed this product for this order.');

  const review = await Review.create({
    order: order._id,
    product: productId,
    shop: order.shop,
    buyer: req.user._id,
    rating: stars(req.body.rating, 'the product'),
    sellerRating: stars(req.body.sellerRating, 'the seller'),
    comment: str(req.body.comment, 1000),
  });
  await Promise.all([recalcProductRating(review.product), recalcShopRating(review.shop)]);
  res.status(201).json({ review, message: 'Thanks for your review!' });
}
