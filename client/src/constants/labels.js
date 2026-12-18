import {
  CATEGORY_STATUS,
  LIMITS,
  FULFILLMENT_TYPE,
  ORDER_STATUS,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_STATUS,
  PRODUCT_CONDITION,
  PRODUCT_STATUS,
  ROLES,
  SHOP_STATUS,
} from './enums';

/** Text and MUI colours for each enum value. */
export const ORDER_STATUS_META = {
  [ORDER_STATUS.PLACED]: { label: 'Placed', color: 'info' },
  [ORDER_STATUS.ACCEPTED]: { label: 'Accepted', color: 'primary' },
  [ORDER_STATUS.SHIPPED]: { label: 'Shipped', color: 'warning' },
  [ORDER_STATUS.DELIVERED]: { label: 'Delivered', color: 'success' },
  [ORDER_STATUS.CANCELLED]: { label: 'Cancelled', color: 'error' },
};

export const PRODUCT_STATUS_META = {
  [PRODUCT_STATUS.PENDING]: { label: 'Pending review', color: 'warning' },
  [PRODUCT_STATUS.ACTIVE]: { label: 'Active', color: 'success' },
  [PRODUCT_STATUS.PAUSED]: { label: 'Paused', color: 'default' },
  [PRODUCT_STATUS.REJECTED]: { label: 'Rejected', color: 'error' },
  [PRODUCT_STATUS.REMOVED]: { label: 'Removed', color: 'error' },
};

export const PAYMENT_LABEL = Object.fromEntries(PAYMENT_METHOD_OPTIONS.map((m) => [m.id, m.label]));

export const PAYMENT_STATUS_META = {
  [PAYMENT_STATUS.UNPAID]: { label: 'Unpaid', color: 'default' },
  [PAYMENT_STATUS.SUBMITTED]: { label: 'Awaiting confirmation', color: 'warning' },
  [PAYMENT_STATUS.PAID]: { label: 'Paid', color: 'success' },
};

export const PK_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Gujranwala',
  'Sialkot',
  'Hyderabad',
  'Bahawalpur',
  'Sargodha',
  'Sukkur',
  'Abbottabad',
  'Mardan',
  'Gujrat',
  'Sahiwal',
  'Sheikhupura',
  'Okara',
  'Rahim Yar Khan',
  'Jhelum',
  'Mirpur',
  'Muzaffarabad',
  'Larkana',
  'Dera Ghazi Khan',
  'Kasur',
  'Chiniot',
  'Nawabshah',
  'Mingora',
  'Gilgit',
  'Skardu',
];

export const CATEGORY_STATUS_META = {
  [CATEGORY_STATUS.APPROVED]: { label: 'Approved', color: 'success' },
  [CATEGORY_STATUS.PENDING]: { label: 'Waiting for approval', color: 'warning' },
  [CATEGORY_STATUS.REJECTED]: { label: 'Rejected', color: 'error' },
};

export const SHOP_STATUS_META = {
  [SHOP_STATUS.ACTIVE]: { label: 'Active', color: 'success' },
  [SHOP_STATUS.SUSPENDED]: { label: 'Suspended', color: 'error' },
};

export const ROLE_LABEL = {
  [ROLES.BUYER]: 'Buyer',
  [ROLES.SELLER]: 'Seller',
  [ROLES.ADMIN]: 'Admin',
};

export const CONDITION_LABEL = {
  [PRODUCT_CONDITION.NEW]: 'New',
  [PRODUCT_CONDITION.USED]: 'Used',
  [PRODUCT_CONDITION.REFURBISHED]: 'Refurbished',
};

export const FULFILLMENT_META = {
  [FULFILLMENT_TYPE.OWN_STOCK]: { label: 'Own stock', help: 'You keep the item and ship it yourself.' },
  [FULFILLMENT_TYPE.DROPSHIPPING]: {
    label: 'Dropshipping',
    help: 'Your supplier ships it to the buyer. Buyers do not see this.',
  },
};

/** Same rule the API checks: 8+ characters with at least one letter and one number. */
export const PASSWORD_RULE = {
  hint: `At least ${LIMITS.PASSWORD_MIN} characters, with a letter and a number`,
  htmlInput: {
    minLength: LIMITS.PASSWORD_MIN,
    maxLength: 128,
    pattern: '(?=.*[A-Za-z])(?=.*\\d).{8,}',
    title: 'Use at least 8 characters with a letter and a number',
  },
};
