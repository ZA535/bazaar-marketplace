import Order from '../models/Order.js';
import Review from '../models/Review.js';
import { recalcProductRating, recalcShopRating } from '../services/rating.service.js';
import { AppError, isId, str } from '../utils/helpers.js';

const stars = (value, label) => {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new AppError(`Please give ${label} from 1 to 5 stars.`, 400);
  return n;
};

// POST /api/reviews   { orderId, productId, rating, sellerRating, comment }
export async function createReview(req, res) {
  const { orderId, productId } = req.body;
  if (!isId(orderId) || !isId(productId)) throw new AppError('Invalid order or product.', 400);
  const order = await Order.findOne({ _id: orderId, buyer: req.user._id });
  if (!order) throw new AppError('Order not found.', 404);
  if (order.status !== 'delivered') throw new AppError('You can review once your order is delivered.', 400);
  if (!order.items.some((i) => String(i.product) === productId)) {
    throw new AppError('This product is not part of the order.', 400);
  }
  if (await Review.exists({ order: order._id, product: productId })) {
    throw new AppError('You have already reviewed this product for this order.', 409);
  }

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
