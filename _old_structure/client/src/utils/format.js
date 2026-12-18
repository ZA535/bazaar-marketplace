export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Bazaar';

export const formatPrice = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;

export const discountPercent = (price, discountPrice) =>
  discountPrice && discountPrice < price ? Math.round((1 - discountPrice / price) * 100) : 0;

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const formatDateTime = (d) =>
  d
    ? new Date(d).toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
    : '';

export function timeAgo(d) {
  if (!d) return '';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(d);
}

export const imgUrl = (src) => src || '/placeholder.svg';

// `color` is an MUI Chip colour.
export const ORDER_STATUS = {
  placed: { label: 'Placed', color: 'info' },
  accepted: { label: 'Accepted', color: 'primary' },
  shipped: { label: 'Shipped', color: 'warning' },
  delivered: { label: 'Delivered', color: 'success' },
  cancelled: { label: 'Cancelled', color: 'error' },
};

export const PRODUCT_STATUS = {
  pending: { label: 'Pending review', color: 'warning' },
  active: { label: 'Active', color: 'success' },
  paused: { label: 'Paused', color: 'default' },
  rejected: { label: 'Rejected', color: 'error' },
  removed: { label: 'Removed', color: 'error' },
};

export const PAYMENT_LABEL = {
  cod: 'Cash on Delivery',
  jazzcash: 'JazzCash',
  easypaisa: 'EasyPaisa',
  bank: 'Bank Transfer',
  card: 'Debit / Credit Card',
};

export const PAYMENT_STATUS = {
  unpaid: { label: 'Unpaid', color: 'default' },
  submitted: { label: 'Awaiting confirmation', color: 'warning' },
  paid: { label: 'Paid', color: 'success' },
};

export const PK_CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar', 'Quetta', 'Gujranwala',
  'Sialkot', 'Hyderabad', 'Bahawalpur', 'Sargodha', 'Sukkur', 'Abbottabad', 'Mardan', 'Gujrat', 'Sahiwal',
  'Sheikhupura', 'Okara', 'Rahim Yar Khan', 'Jhelum', 'Mirpur', 'Muzaffarabad', 'Larkana', 'Dera Ghazi Khan',
  'Kasur', 'Chiniot', 'Nawabshah', 'Mingora', 'Gilgit', 'Skardu',
];
