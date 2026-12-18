import { PRODUCT_STATUS, ROLES, SHOP_STATUS } from '../../constants/enums.js';
import Shop from '../shops/shop.model.js';

/** Shop fields shown on product cards. */
export const SHOP_CARD_FIELDS = 'name slug logo city rating isVerified';

/** Product fields hidden on public lists (seller-only or heavy). */
export const CARD_FIELDS = '-description -options -views -rejectionReason -isApproved -fulfillmentType';

/** Public products must be active and from a shop that is not suspended. */
export async function publicProductFilter() {
  const suspended = await Shop.find({ status: SHOP_STATUS.SUSPENDED }).distinct('_id');
  return { status: PRODUCT_STATUS.ACTIVE, ...(suspended.length ? { shop: { $nin: suspended } } : {}) };
}

/** The product's seller or an admin may see hidden products and seller-only fields. */
export const canSeeHidden = (user, product) =>
  Boolean(user && (user.role === ROLES.ADMIN || String(user._id) === String(product.seller?._id || product.seller)));
