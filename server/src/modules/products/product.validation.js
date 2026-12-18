import { FULFILLMENT_TYPE, LIMITS, PRODUCT_CONDITION, values } from '../../constants/enums.js';
import { MESSAGES } from '../../constants/messages.js';
import { AppError } from '../../utils/AppError.js';
import { isId, isSafeImageUrl, num, oneOf, str } from '../../utils/validators.js';
import Category from '../categories/category.model.js';

/** Validates the seller's product form. Only known fields are kept (no mass assignment). */
export async function readProductInput(body) {
  const title = str(body.title, 150);
  if (title.length < 5) throw AppError.badRequest('Title must be at least 5 characters.');

  if (!isId(body.category)) throw AppError.badRequest('Please choose a category.');
  const category = await Category.findOne({ _id: body.category, ...Category.visibleFilter() });
  if (!category) throw AppError.badRequest('Please choose a valid category.');

  const price = num(body.price);
  if (!price || Number.isNaN(price) || price < 1 || price > 100000000)
    throw AppError.badRequest('Enter a price of at least Rs. 1.');
  let discountPrice = num(body.discountPrice);
  if (Number.isNaN(discountPrice) || (discountPrice !== null && discountPrice < 0))
    throw AppError.badRequest('Discount price is not valid.');
  if (discountPrice === 0) discountPrice = null;
  if (discountPrice !== null && discountPrice >= price)
    throw AppError.badRequest('Discount price must be lower than the price.');

  const stock = num(body.stock);
  if (stock === null || Number.isNaN(stock) || stock < 0 || stock > 1000000 || !Number.isInteger(stock)) {
    throw AppError.badRequest('Stock must be a whole number (0 or more).');
  }

  const rawImages = Array.isArray(body.images) ? body.images.slice(0, LIMITS.PRODUCT_IMAGES_MAX + 1) : [];
  if (rawImages.some((src) => !isSafeImageUrl(src))) throw AppError.badRequest(MESSAGES.IMAGE_URL_INVALID);
  const images = [...new Set(rawImages)];
  if (images.length < 1) throw AppError.badRequest('Add at least 1 product image.');
  if (images.length > LIMITS.PRODUCT_IMAGES_MAX)
    throw AppError.badRequest(`You can add up to ${LIMITS.PRODUCT_IMAGES_MAX} images.`);

  const options = (Array.isArray(body.options) ? body.options.slice(0, 10) : [])
    .map((o) => ({
      name: str(o?.name, 30),
      values: [...new Set((Array.isArray(o?.values) ? o.values : []).map((v) => str(v, 40)).filter(Boolean))].slice(
        0,
        LIMITS.OPTION_VALUES_MAX
      ),
    }))
    .filter((o) => o.name && o.values.length)
    .slice(0, LIMITS.PRODUCT_OPTIONS_MAX);

  return {
    title,
    category: category._id,
    description: str(body.description, 5000),
    price,
    discountPrice,
    stock,
    images,
    options,
    fulfillmentType: oneOf(body.fulfillmentType, values(FULFILLMENT_TYPE), FULFILLMENT_TYPE.OWN_STOCK),
    condition: oneOf(body.condition, values(PRODUCT_CONDITION), PRODUCT_CONDITION.NEW),
  };
}
