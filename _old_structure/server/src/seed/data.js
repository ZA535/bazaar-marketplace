export const CATEGORIES = [
  { name: 'Fashion', icon: '👗', children: ['Men', 'Women', 'Kids', 'Shoes'] },
  { name: 'Electronics', icon: '🎧', children: ['Audio', 'Wearables', 'Accessories'] },
  { name: 'Mobiles', icon: '📱', children: ['Phones', 'Chargers & Cables'] },
  { name: 'Home', icon: '🏠', children: ['Kitchen', 'Bedding', 'Decor'] },
  { name: 'Beauty', icon: '💄', children: ['Skin Care', 'Hair Care', 'Makeup'] },
  { name: 'Jewellery', icon: '💍', children: ['Bridal', 'Bangles', 'Men'] },
  { name: 'Toys', icon: '🧸', children: [] },
  { name: 'Sports', icon: '🏏', children: [] },
  { name: 'Groceries', icon: '🛒', children: [] },
  { name: 'Books', icon: '📚', children: [] },
];

export const SHOPS = [
  {
    name: 'Lahore Fashion House',
    owner: 'Usman Tariq',
    phone: '03211111111',
    city: 'Lahore',
    address: 'Shop 14, Liberty Market, Gulberg',
    emoji: '👘',
    colors: ['#be123c', '#f97316'],
    description: 'Eastern wear, lawn suits and handmade footwear. Stitched with care in Lahore since 2015.',
    paymentMethods: ['cod', 'jazzcash', 'easypaisa'],
    paymentAccounts: {
      jazzcash: { accountTitle: 'Usman Tariq', accountNumber: '03211111111' },
      easypaisa: { accountTitle: 'Usman Tariq', accountNumber: '03211111111' },
    },
    shippingFee: 200,
  },
  {
    name: 'TechZone Karachi',
    owner: 'Bilal Ahmed',
    phone: '03222222222',
    city: 'Karachi',
    address: 'Office 5, Saddar Electronics Market',
    emoji: '🔌',
    colors: ['#0f172a', '#2563eb'],
    description: 'Original gadgets and accessories with 7-day checking warranty. Fast nationwide delivery.',
    paymentMethods: ['cod', 'jazzcash', 'bank'],
    paymentAccounts: {
      jazzcash: { accountTitle: 'Bilal Ahmed', accountNumber: '03222222222' },
      bank: { bankName: 'Meezan Bank', accountTitle: 'TechZone Karachi', accountNumber: '0101234567890', iban: 'PK36MEZN0001010123456789' },
    },
    shippingFee: 250,
  },
  {
    name: 'Islamabad Home & Living',
    owner: 'Sana Malik',
    phone: '03333333333',
    city: 'Islamabad',
    address: 'Plot 22, F-10 Markaz',
    emoji: '🪴',
    colors: ['#065f46', '#84cc16'],
    description: 'Kitchen, bedding, beauty and gifts for every home. Free delivery in Islamabad & Rawalpindi.',
    paymentMethods: ['cod', 'easypaisa', 'bank'],
    paymentAccounts: {
      easypaisa: { accountTitle: 'Sana Malik', accountNumber: '03333333333' },
      bank: { bankName: 'HBL', accountTitle: 'Sana Malik', accountNumber: '12345678901234', iban: 'PK24HABB0012345678901234' },
    },
    shippingFee: 0,
  },
];

const sizes = { name: 'Size', values: ['S', 'M', 'L', 'XL'] };

export const PRODUCTS = [
  // Lahore Fashion House (0)
  { shop: 0, category: 'fashion-men', title: "Men's Cotton Kurta Shalwar Suit", emoji: '👔', colors: ['#1e40af', '#60a5fa'], price: 3499, discountPrice: 2799, stock: 40, options: [sizes, { name: 'Color', values: ['White', 'Black', 'Navy'] }], featured: true, description: 'Soft wash-and-wear cotton suit, perfect for daily and Friday wear. Regular fit with side pockets.' },
  { shop: 0, category: 'fashion-women', title: "Women's Embroidered Lawn 3-Piece", emoji: '👗', colors: ['#db2777', '#f9a8d4'], price: 5499, discountPrice: 4499, stock: 25, options: [{ name: 'Type', values: ['Unstitched', 'Stitched'] }], featured: true, description: 'Embroidered lawn shirt, chiffon dupatta and dyed trouser. Fabric: 3 m shirt, 2.5 m dupatta, 2.5 m trouser.' },
  { shop: 0, category: 'fashion-shoes', title: 'Handmade Leather Peshawari Chappal', emoji: '👞', colors: ['#78350f', '#d97706'], price: 2999, stock: 30, options: [{ name: 'Size', values: ['7', '8', '9', '10', '11'] }], description: 'Genuine cow leather with tyre sole. Handmade by artisans; comfortable for all-day wear.' },
  { shop: 0, category: 'fashion-kids', title: 'Kids Cotton Kurta Pajama Set', emoji: '🧒', colors: ['#0e7490', '#67e8f9'], price: 1899, discountPrice: 1599, stock: 35, options: [{ name: 'Age', values: ['2-3 Y', '4-5 Y', '6-7 Y', '8-9 Y'] }], description: 'Comfortable cotton kurta pajama for boys. Ideal for Eid and family events.' },
  { shop: 0, category: 'jewellery-bridal', title: 'Kundan Bridal Jewellery Set', emoji: '💍', colors: ['#a16207', '#facc15'], price: 12999, discountPrice: 9999, stock: 8, featured: true, fulfillmentType: 'dropshipping', description: 'Necklace, earrings and tikka with kundan and pearl work. Comes in a gift box.' },
  { shop: 0, category: 'jewellery-bangles', title: 'Silver Plated Bangles (Set of 4)', emoji: '📿', colors: ['#64748b', '#cbd5e1'], price: 1999, stock: 50, options: [{ name: 'Size', values: ['2.4', '2.6', '2.8'] }], description: 'Tarnish-resistant silver plating with delicate engraving.' },
  { shop: 0, category: 'fashion-women', title: 'Pashmina Style Winter Shawl', emoji: '🧣', colors: ['#7c2d12', '#fb923c'], price: 3299, discountPrice: 2699, stock: 20, options: [{ name: 'Color', values: ['Maroon', 'Beige', 'Black'] }], description: 'Warm, soft and lightweight shawl with paisley border. 40 x 80 inches.' },
  { shop: 0, category: 'jewellery-men', title: "Men's Stainless Steel Bracelet", emoji: '⌚', colors: ['#334155', '#94a3b8'], price: 1499, stock: 45, description: 'Rust-proof 316L steel bracelet with magnetic clasp.' },

  // TechZone Karachi (1)
  { shop: 1, category: 'electronics-audio', title: 'Wireless Bluetooth Earbuds with Charging Case', emoji: '🎧', colors: ['#111827', '#6366f1'], price: 3999, discountPrice: 2999, stock: 60, options: [{ name: 'Color', values: ['Black', 'White'] }], featured: true, description: 'Bluetooth 5.3, 24-hour battery with case, touch controls and clear calls.' },
  { shop: 1, category: 'mobiles-chargers-and-cables', title: '20000mAh Fast Charging Power Bank', emoji: '🔋', colors: ['#14532d', '#22c55e'], price: 4599, stock: 35, description: '22.5W fast charging, dual USB + Type-C, LED battery display.' },
  { shop: 1, category: 'electronics-wearables', title: 'Smart Watch Fitness Tracker', emoji: '⌚', colors: ['#1e1b4b', '#a855f7'], price: 6999, discountPrice: 5499, stock: 22, options: [{ name: 'Strap', values: ['Black', 'Pink', 'Blue'] }], featured: true, description: 'Heart rate, SpO2, step counter, sleep tracking and WhatsApp notifications. 7-day battery.' },
  { shop: 1, category: 'mobiles-chargers-and-cables', title: '25W Type-C Fast Charger with Cable', emoji: '🔌', colors: ['#0c4a6e', '#38bdf8'], price: 1299, discountPrice: 999, stock: 80, description: 'PD fast charger compatible with Samsung, Infinix, Tecno and iPhone (with C-to-Lightning cable).' },
  { shop: 1, category: 'mobiles-phones', title: 'Android Smartphone 8GB / 128GB', emoji: '📱', colors: ['#020617', '#0ea5e9'], price: 45999, discountPrice: 42999, stock: 10, options: [{ name: 'Color', values: ['Midnight Black', 'Ocean Blue'] }], condition: 'new', description: '6.6" 90Hz display, 50MP camera, 5000mAh battery. PTA approved with 1-year warranty.' },
  { shop: 1, category: 'electronics-accessories', title: 'Tempered Glass Screen Protector', emoji: '🛡️', colors: ['#164e63', '#22d3ee'], price: 499, stock: 200, fulfillmentType: 'dropshipping', description: '9H hardness, full glue, edge-to-edge protection. Tell us your phone model in chat.' },
  { shop: 1, category: 'electronics-audio', title: 'Portable Bluetooth Speaker Waterproof', emoji: '🔊', colors: ['#7f1d1d', '#ef4444'], price: 3499, stock: 30, description: 'IPX6 waterproof, deep bass, 12-hour playtime and built-in mic.' },
  { shop: 1, category: 'electronics', title: 'Used Laptop Core i5 8th Gen 8GB/256GB SSD', emoji: '💻', colors: ['#1f2937', '#9ca3af'], price: 69999, stock: 4, condition: 'used', description: 'Excellent condition business laptop. 14" FHD, backlit keyboard, 3-hour battery. 15-day checking warranty.' },

  // Islamabad Home & Living (2)
  { shop: 2, category: 'home-kitchen', title: 'Ceramic Dinner Set 32 Pieces', emoji: '🍽️', colors: ['#0f766e', '#5eead4'], price: 8999, discountPrice: 7499, stock: 12, featured: true, description: 'Microwave-safe ceramic dinner set for 6 people with serving dishes.' },
  { shop: 2, category: 'home-kitchen', title: 'Non-Stick Cookware Set 7 Pieces', emoji: '🍳', colors: ['#7c2d12', '#f59e0b'], price: 6499, stock: 18, description: 'Granite-coated pans and pots with glass lids. PFOA free.' },
  { shop: 2, category: 'home-bedding', title: 'Cotton Bedsheet King Size with 2 Pillow Covers', emoji: '🛏️', colors: ['#312e81', '#818cf8'], price: 2999, discountPrice: 2499, stock: 40, options: [{ name: 'Design', values: ['Floral Blue', 'Grey Check', 'Plain White'] }], description: '100% cotton, 250 thread count, fits 6.5 x 7 ft mattress.' },
  { shop: 2, category: 'home-decor', title: 'Wooden Wall Clock Handcrafted', emoji: '🕰️', colors: ['#713f12', '#ca8a04'], price: 2499, stock: 15, description: 'Silent sweep movement, 14-inch sheesham wood frame.' },
  { shop: 2, category: 'beauty-skin-care', title: 'Vitamin C Brightening Face Serum 30ml', emoji: '🧴', colors: ['#c2410c', '#fdba74'], price: 1499, discountPrice: 1199, stock: 70, description: '20% Vitamin C with hyaluronic acid. For all skin types.' },
  { shop: 2, category: 'beauty-hair-care', title: 'Herbal Hair Oil 200ml', emoji: '🌿', colors: ['#166534', '#4ade80'], price: 799, stock: 90, description: 'Amla, coconut and almond blend to reduce hair fall.' },
  { shop: 2, category: 'beauty-makeup', title: 'Matte Lipstick Set of 6', emoji: '💄', colors: ['#9f1239', '#fb7185'], price: 1899, discountPrice: 1499, stock: 55, description: 'Long-lasting, smudge-proof shades for everyday and party looks.' },
  { shop: 2, category: 'toys', title: 'Remote Control Racing Car', emoji: '🏎️', colors: ['#b91c1c', '#fbbf24'], price: 3499, discountPrice: 2899, stock: 20, description: 'Rechargeable 1:16 scale RC car with 2.4GHz remote. Ages 6+.' },
  { shop: 2, category: 'toys', title: 'Building Blocks 500 Pieces', emoji: '🧱', colors: ['#1d4ed8', '#facc15'], price: 2499, stock: 25, description: 'Creative construction bricks compatible with major brands. Ages 4+.' },
  { shop: 2, category: 'toys', title: 'Soft Teddy Bear 2 Feet', emoji: '🧸', colors: ['#92400e', '#fcd34d'], price: 1999, stock: 30, description: 'Huggable, super-soft plush teddy. A perfect gift.' },
  { shop: 2, category: 'sports', title: 'Yoga Mat 6mm Anti-Slip', emoji: '🧘', colors: ['#5b21b6', '#c4b5fd'], price: 1799, stock: 40, options: [{ name: 'Color', values: ['Purple', 'Teal', 'Black'] }], description: 'Thick TPE mat with carrying strap. 183 x 61 cm.' },
  { shop: 1, category: 'sports', title: 'Cricket Bat English Willow', emoji: '🏏', colors: ['#365314', '#a3e635'], price: 8999, discountPrice: 7999, stock: 9, description: 'Grade 2 English willow, full size, pre-knocked and ready to play.' },
];
