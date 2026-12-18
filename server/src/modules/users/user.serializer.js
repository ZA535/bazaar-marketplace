/** The user object the client receives. Never includes password or security fields. */
export function serializeUser(user, shop = null) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    avatar: user.avatar || '',
    isPhoneVerified: user.isPhoneVerified,
    savedAddress: user.savedAddress || null,
    cartCount: (user.cart || []).reduce((sum, item) => sum + item.quantity, 0),
    wishlist: (user.wishlist || []).map(String),
    shop: shop ? { _id: shop._id, name: shop.name, slug: shop.slug, logo: shop.logo, status: shop.status } : null,
    createdAt: user.createdAt,
  };
}
