export const APP_NAME = import.meta.env.VITE_APP_NAME || 'Bazaar';

export const formatPrice = (n) => `Rs. ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;

export const discountPercent = (price, discountPrice) =>
  discountPrice && discountPrice < price ? Math.round((1 - discountPrice / price) * 100) : 0;

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export const formatDateTime = (d) =>
  d ? new Date(d).toLocaleString('en-PK', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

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
