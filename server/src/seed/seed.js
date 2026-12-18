/**
 * Demo data: admin, categories, 3 seller shops with products, a buyer, banners,
 * and a few delivered orders with reviews so ratings and "Best Selling" show up.
 *
 *   npm run seed            -> only runs on an empty database
 *   npm run seed -- --force -> wipes ALL data first (never use on a live site)
 */
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { UPLOAD_ROOT } from '../config/paths.js';
import {
  CATEGORY_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  PRODUCT_STATUS,
  ROLES,
} from '../constants/enums.js';
import Otp from '../modules/auth/otp.model.js';
import Banner from '../modules/banners/banner.model.js';
import Category from '../modules/categories/category.model.js';
import { Conversation, Message } from '../modules/chat/chat.model.js';
import Order from '../modules/orders/order.model.js';
import Product from '../modules/products/product.model.js';
import { recalcProductRating, recalcShopRating } from '../modules/reviews/rating.service.js';
import Review from '../modules/reviews/review.model.js';
import Shop from '../modules/shops/shop.model.js';
import User from '../modules/users/user.model.js';
import { randomSuffix, slugify } from '../utils/validators.js';
import { CATEGORIES, PRODUCTS, SHOPS } from './data.js';

const SEED_DIR = path.join(UPLOAD_ROOT, 'seed');

const escapeXml = (s) =>
  s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

function wrap(text, max = 18) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > max) {
      lines.push(line.trim());
      line = w;
    } else line += ` ${w}`;
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 3);
}

/** Writes a simple illustrated SVG placeholder and returns its public URL. */
function svgImage(name, { emoji, title, from, to, variant = 0 }) {
  const lines = wrap(title);
  const angle = [0, 35, 70, 110, 145][variant % 5];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <defs><linearGradient id="g" gradientTransform="rotate(${angle} .5 .5)"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
  <rect width="800" height="800" fill="url(#g)"/>
  <circle cx="400" cy="330" r="${200 - variant * 12}" fill="#ffffff" fill-opacity="0.22"/>
  <text x="400" y="400" font-size="${220 - variant * 15}" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${emoji}</text>
  ${lines
    .map(
      (l, i) =>
        `<text x="400" y="${620 + i * 52}" font-size="42" font-weight="700" text-anchor="middle" fill="#ffffff" font-family="Inter,Segoe UI,Arial,sans-serif">${escapeXml(l)}</text>`
    )
    .join('\n  ')}
</svg>`;
  fs.writeFileSync(path.join(SEED_DIR, `${name}.svg`), svg);
  return `/uploads/seed/${name}.svg`;
}

function bannerImage(name, { title, emoji, from, to }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="500" viewBox="0 0 1600 500">
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
  <rect width="1600" height="500" fill="url(#g)"/>
  <circle cx="1250" cy="250" r="260" fill="#fff" fill-opacity="0.12"/>
  <circle cx="1420" cy="80" r="120" fill="#fff" fill-opacity="0.08"/>
  <text x="1250" y="330" font-size="230" text-anchor="middle" font-family="Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif">${emoji}</text>
  <text x="80" y="460" font-size="22" fill="#fff" fill-opacity="0.5" font-family="Arial">${escapeXml(title)}</text>
</svg>`;
  fs.writeFileSync(path.join(SEED_DIR, `${name}.svg`), svg);
  return `/uploads/seed/${name}.svg`;
}

async function run() {
  const force = process.argv.includes('--force');
  await connectDB(); // refuses databases that don't look like this app's own (see config/db.js)
  const dbName = mongoose.connection.name;

  if (!force && (await User.exists({ role: { $ne: ROLES.ADMIN } }))) {
    console.log(`\nNothing was added: database "${dbName}" already has users, so the demo accounts were NOT created.`);
    console.log('Run "npm run seed:force" to wipe this database and load the demo data.\n');
    return;
  }
  if (force) {
    console.log('Wiping existing data...');
    await Promise.all(
      [User, Shop, Category, Product, Order, Review, Banner, Otp, Conversation, Message].map((M) => M.deleteMany({}))
    );
  }
  fs.mkdirSync(SEED_DIR, { recursive: true });

  // Admin
  const existingAdmin = await User.findOne({ role: ROLES.ADMIN });
  const admin =
    existingAdmin ||
    (await User.create({
      name: env.adminName,
      email: env.adminEmail,
      phone: env.adminPhone,
      password: env.adminPassword,
      role: ROLES.ADMIN,
      isPhoneVerified: true,
    }));

  // Categories
  const catBySlug = {};
  for (const [i, c] of CATEGORIES.entries()) {
    const parent = await Category.create({
      name: c.name,
      slug: slugify(c.name),
      icon: c.icon,
      sortOrder: i,
      status: CATEGORY_STATUS.APPROVED,
    });
    catBySlug[slugify(c.name)] = parent;
    for (const child of c.children || []) {
      const sub = await Category.create({
        name: child,
        slug: slugify(`${c.name} ${child}`),
        icon: c.icon,
        parent: parent._id,
        status: CATEGORY_STATUS.APPROVED,
      });
      catBySlug[slugify(`${c.name} ${child}`)] = sub;
    }
  }

  // Sellers and shops
  const shops = [];
  for (const [i, s] of SHOPS.entries()) {
    const owner = await User.create({
      name: s.owner,
      email: `seller${i + 1}@bazaar.pk`,
      phone: s.phone,
      password: 'Seller@123',
      role: ROLES.SELLER,
      isPhoneVerified: true,
    });
    const logo = svgImage(`shop-${i + 1}`, { emoji: s.emoji, title: '', from: s.colors[0], to: s.colors[1] });
    const shop = await Shop.create({
      owner: owner._id,
      name: s.name,
      slug: `${slugify(s.name)}-${randomSuffix(4)}`,
      description: s.description,
      logo,
      phone: s.phone,
      email: owner.email,
      city: s.city,
      address: s.address,
      paymentMethods: s.paymentMethods,
      paymentAccounts: s.paymentAccounts,
      shippingFee: s.shippingFee,
      isVerified: i < 2,
    });
    shops.push({ shop, owner });
  }

  // Buyer
  const buyer = await User.create({
    name: 'Ayesha Khan',
    email: 'buyer@bazaar.pk',
    phone: '03111234567',
    password: 'Buyer@123',
    isPhoneVerified: true,
    savedAddress: {
      fullName: 'Ayesha Khan',
      phone: '03111234567',
      address: 'House 12, Street 4, Gulberg III',
      city: 'Lahore',
    },
  });

  // Products
  const products = [];
  for (const [i, p] of PRODUCTS.entries()) {
    const { shop, owner } = shops[p.shop];
    const category = catBySlug[p.category];
    if (!category) throw new Error(`Unknown category ${p.category}`);
    const images = Array.from({ length: p.imageCount || 3 }, (_, v) =>
      svgImage(`p${i + 1}-${v + 1}`, { emoji: p.emoji, title: p.title, from: p.colors[0], to: p.colors[1], variant: v })
    );
    const product = await Product.create({
      seller: owner._id,
      shop: shop._id,
      title: p.title,
      slug: `${slugify(p.title)}-${randomSuffix(6)}`,
      category: category._id,
      description: p.description,
      price: p.price,
      discountPrice: p.discountPrice || null,
      stock: p.stock,
      images,
      options: p.options || [],
      fulfillmentType: p.fulfillmentType || 'own_stock',
      condition: p.condition || 'new',
      status: PRODUCT_STATUS.ACTIVE,
      isApproved: true,
      isFeatured: Boolean(p.featured),
      location: shop.city,
      createdAt: new Date(Date.now() - (PRODUCTS.length - i) * 3600 * 1000),
    });
    products.push(product);
  }

  // A pending product so the admin approval queue is not empty.
  await Product.create({
    seller: shops[1].owner._id,
    shop: shops[1].shop._id,
    title: 'Gaming Mouse RGB 7200 DPI',
    slug: `gaming-mouse-rgb-7200-dpi-${randomSuffix(6)}`,
    category: catBySlug.electronics._id,
    description: 'Ergonomic wired gaming mouse with 7 programmable buttons and RGB lighting.',
    price: 2799,
    stock: 25,
    images: [svgImage('pending-1', { emoji: '🖱️', title: 'Gaming Mouse RGB', from: '#0f172a', to: '#7c3aed' })],
    status: PRODUCT_STATUS.PENDING,
    isApproved: false,
    location: shops[1].shop.city,
  });

  // Delivered orders with reviews
  const comments = [
    'Exactly as shown in the pictures. Fast delivery!',
    'Good quality for the price. Seller was very responsive.',
    'Packaging was excellent. Will order again.',
    'Very happy with this purchase, recommended.',
    'Product is nice, delivery took a little longer than expected.',
  ];
  const sold = [0, 1, 3, 4, 6, 7, 9, 12, 14, 16];
  for (const [n, idx] of sold.entries()) {
    const product = products[idx];
    const { shop, owner } = shops.find((s) => String(s.shop._id) === String(product.shop));
    const quantity = (n % 3) + 1;
    const placedAt = new Date(Date.now() - (30 - n * 2) * 24 * 3600 * 1000);
    const deliveredAt = new Date(placedAt.getTime() + 3 * 24 * 3600 * 1000);
    const selectedOptions = (product.options || []).map((o) => ({ name: o.name, value: o.values[0] }));
    const itemsTotal = product.effectivePrice * quantity;
    const order = await Order.create({
      orderNumber: `SEED-${String(n + 1).padStart(3, '0')}`,
      buyer: buyer._id,
      seller: owner._id,
      shop: shop._id,
      items: [
        {
          product: product._id,
          title: product.title,
          slug: product.slug,
          image: product.images[0],
          price: product.effectivePrice,
          quantity,
          selectedOptions,
          subtotal: itemsTotal,
        },
      ],
      itemsTotal,
      shippingFee: shop.shippingFee,
      total: itemsTotal + shop.shippingFee,
      shippingAddress: buyer.savedAddress,
      paymentMethod: n % 4 === 1 ? PAYMENT_METHOD.JAZZCASH : PAYMENT_METHOD.COD,
      payment: {
        status: PAYMENT_STATUS.PAID,
        paidAt: deliveredAt,
        transactionId: n % 4 === 1 ? `JC${100000 + n}` : '',
      },
      status: ORDER_STATUS.DELIVERED,
      tracking: { courier: 'TCS', trackingNumber: `77${1000000 + n}`, shippedAt: placedAt },
      deliveredAt,
      timeline: [
        { status: ORDER_STATUS.PLACED, note: 'Order placed', at: placedAt },
        { status: ORDER_STATUS.ACCEPTED, note: 'Seller accepted the order', at: placedAt },
        { status: ORDER_STATUS.SHIPPED, note: `TCS · Tracking #77${1000000 + n}`, at: placedAt },
        { status: ORDER_STATUS.DELIVERED, note: 'Buyer confirmed delivery', at: deliveredAt },
      ],
      createdAt: placedAt,
    });
    await Product.updateOne({ _id: product._id }, { $inc: { soldCount: quantity * (5 - (n % 4)) } });
    await Shop.updateOne({ _id: shop._id }, { $inc: { totalSales: 1 } });
    await Review.create({
      order: order._id,
      product: product._id,
      shop: shop._id,
      buyer: buyer._id,
      rating: n % 5 === 4 ? 4 : 5,
      sellerRating: n % 3 === 2 ? 4 : 5,
      comment: comments[n % comments.length],
    });
    await recalcProductRating(product._id);
    await recalcShopRating(shop._id);
  }

  // Banners
  const banners = [
    {
      title: 'Sell for FREE on Bazaar',
      subtitle: 'No listing fee. No commission. List up to 20 products today.',
      emoji: '🏪',
      from: '#1e3a8a',
      to: '#2563eb',
      link: '/register?as=seller',
      buttonText: 'Start selling',
    },
    {
      title: 'Winter Fashion Sale',
      subtitle: 'Kurtas, shawls and more from trusted local sellers.',
      emoji: '🧥',
      from: '#7c2d12',
      to: '#ea580c',
      link: '/search?category=fashion',
      buttonText: 'Shop fashion',
    },
    {
      title: 'Gadgets under Rs. 5,000',
      subtitle: 'Earbuds, power banks, smart watches and chargers.',
      emoji: '🎧',
      from: '#134e4a',
      to: '#0d9488',
      link: '/search?category=electronics&maxPrice=5000',
      buttonText: 'Explore deals',
    },
  ];
  for (const [i, b] of banners.entries()) {
    await Banner.create({
      title: b.title,
      subtitle: b.subtitle,
      image: bannerImage(`banner-${i + 1}`, b),
      link: b.link,
      buttonText: b.buttonText,
      bgColor: b.from,
      sortOrder: i,
    });
  }

  console.log('\nSeed complete ✅');
  console.log(
    '  Admin : ',
    admin.email,
    '/',
    existingAdmin ? '(existing admin kept – password not changed)' : env.adminPassword
  );
  console.log('  Seller: seller1@bazaar.pk / Seller@123  (also seller2, seller3)');
  console.log('  Buyer : buyer@bazaar.pk / Buyer@123');
}

run()
  .catch((err) => {
    console.error(`\nSeed failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
