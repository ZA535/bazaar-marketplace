import Review from '../models/Review.js';
import Product from '../models/Product.js';
import Shop from '../models/Shop.js';

const round = (n) => Math.round(n * 10) / 10;

export async function recalcProductRating(productId) {
  const [stats] = await Review.aggregate([
    { $match: { product: productId } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await Product.updateOne(
    { _id: productId },
    { rating: { average: stats ? round(stats.average) : 0, count: stats ? stats.count : 0 } }
  );
}

export async function recalcShopRating(shopId) {
  const [stats] = await Review.aggregate([
    { $match: { shop: shopId } },
    { $group: { _id: null, average: { $avg: '$sellerRating' }, count: { $sum: 1 } } },
  ]);
  await Shop.updateOne(
    { _id: shopId },
    { rating: { average: stats ? round(stats.average) : 0, count: stats ? stats.count : 0 } }
  );
}
