// Buyer pays the seller directly in Phase 1. The platform never holds money.
export const PAYMENT_METHODS = [
  { id: 'cod', label: 'Cash on Delivery', enabled: true, needsAccount: false },
  { id: 'jazzcash', label: 'JazzCash', enabled: true, needsAccount: true },
  { id: 'easypaisa', label: 'EasyPaisa', enabled: true, needsAccount: true },
  { id: 'bank', label: 'Bank Transfer', enabled: true, needsAccount: true },
  { id: 'card', label: 'Debit / Credit Card', enabled: false, needsAccount: false, note: 'Coming soon' },
];

export const SELLER_PAYMENT_METHODS = PAYMENT_METHODS.filter((m) => m.enabled).map((m) => m.id);
export const ALL_PAYMENT_METHODS = PAYMENT_METHODS.map((m) => m.id);

export const PRODUCT_STATUSES = ['pending', 'active', 'paused', 'rejected', 'removed'];
// Statuses that count towards the free listing limit.
export const LISTED_STATUSES = ['pending', 'active'];

export const ORDER_STATUSES = ['placed', 'accepted', 'shipped', 'delivered', 'cancelled'];
export const PAYMENT_STATUSES = ['unpaid', 'submitted', 'paid'];

export const COURIERS = [
  'TCS',
  'Leopards Courier',
  'M&P',
  'Trax',
  'PostEx',
  'Call Courier',
  'BlueEx',
  'Pakistan Post',
  'Self Delivery',
  'Other',
];

export const CONDITIONS = ['new', 'used', 'refurbished'];
export const FULFILLMENT_TYPES = ['own_stock', 'dropshipping'];
