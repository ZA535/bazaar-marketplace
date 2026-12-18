# Bazaar – Multi-vendor Marketplace (Phase 1)

An eBay / Daraz style marketplace built with **MongoDB, Express, React (Vite) and Node** (MERN).
The UI uses **MUI (Material UI v9)** with a custom theme in `client/src/theme.js`, and React components are
written in plain **`.js` files** (a tiny plugin in `client/vite.config.js` lets Vite read JSX in `.js`).
Sellers list for **free** (no fee, no commission, up to 20 active products). Buyers pay the seller
**directly** – the platform never holds money.

> "Bazaar" is a placeholder name. Change `APP_NAME` in `server/.env` and `VITE_APP_NAME` in `client/.env`.

---

## Quick start

Requirements: **Node.js 20.19+** and **MongoDB 6+** (local or Atlas).

```bash
# 1. Install everything
npm run install:all

# 2. Create the .env files (also runs automatically before `npm run dev` / `npm run seed`).
#    Copies server/.env.example -> server/.env with a random JWT_SECRET. Edit MONGO_URI if
#    you use MongoDB Atlas instead of a local MongoDB.
npm run setup:env

# 3. Load demo data (categories, 3 shops, 28 products, orders, reviews, banners)
npm run seed

# 4. Run API (http://localhost:5000) + web app (http://localhost:5173)
npm run dev
```

### Database

`server/.env` → `MONGO_URI` must point at this app's own database, e.g.
`mongodb://127.0.0.1:27017/bazaar` (or an Atlas URI ending in `/bazaar`). The server prints
`MongoDB connected: host/name` on start and refuses to run on a database whose name does not
contain `bazaar` or `marketplace` (set `ALLOW_ANY_DB=true` to override), so it can never write into
another project's data. Values in `server/.env` win over variables exported in your shell.

### Demo accounts (after `npm run seed`)

| Role   | Login                                     | Password    |
| ------ | ----------------------------------------- | ----------- |
| Admin  | admin@bazaar.pk                           | Admin@12345 |
| Seller | seller1@bazaar.pk (also seller2, seller3) | Seller@123  |
| Buyer  | buyer@bazaar.pk                           | Buyer@123   |

You can log in with email **or** phone. Change the admin password after first login.

### OTP in development

`SMS_PROVIDER=console` prints every OTP in the API terminal **and** shows it on the verify screen
(yellow "Development mode" box). No SMS account needed while building.

To send real SMS, set `SMS_PROVIDER=http` and fill `SMS_API_URL` (and optionally `SMS_API_METHOD`,
`SMS_API_BODY`, `SMS_API_HEADERS`) with your gateway's API. Most Pakistani SMS gateways work with a
single URL like `https://gateway/send?key=KEY&to={phone92}&msg={message}`. To add Twilio or another
SDK, drop a file in `server/src/modules/auth/sms/` and register it in `index.js`.

### Re-seeding

`npm run seed` only runs on an empty database. `npm run seed:force` **wipes all data** and reseeds –
never run it on a live site.

---

## What's included (mapped to the spec)

**User roles**

- Buyer – browse, search, cart, wishlist, checkout, track orders, review, chat.
- Seller – any user can open a shop (`/seller/onboarding`); the account becomes a seller.
- Admin – `/admin`: users, product approvals, shops, orders, categories, banners.

**Homepage** – search bar with category filter, category slider, offer banner slider (admin-managed),
Featured (admin-picked), New Arrivals, Best Selling, Top Sellers, "Sell for free" call-to-action.

**Seller**

- Signup/login with email + phone + OTP (password login, phone-OTP login, OTP password reset).
- Dashboard: My Products, My Orders, My Earnings, Shop Profile, Messages.
- **Free listing limit**: max 20 active products (`FREE_LISTING_LIMIT`). Active + pending-review count;
  paused/rejected don't. At the limit the API returns `code: LISTING_LIMIT` and the UI shows
  **"Upgrade to list more - Coming Soon"**.
- Add product: title, category/sub-category, condition, price, discount price, stock, description,
  up to 6 images (reorder, first = cover), variations (Size/Color/…), **Own Stock / Dropshipping**.
- Edit / delete / pause / re-activate anytime.
- Orders: accept → mark shipped (courier + **tracking number**) → delivered; cancel with reason
  (stock is restored); confirm or reject buyer's JazzCash/EasyPaisa/bank payment.
- Shop page: name, logo, banner, rating, city, sales, all products, reviews.

**Buyer**

- Search by keyword; filter by category, price, seller location, rating, condition; sort.
- Product page: gallery, price/discount, options, stock, description, seller card + rating,
  reviews, related products, wishlist, chat with seller, Buy it now / Add to cart.
- Checkout: name, phone, address, city. A cart with several sellers becomes **one order per seller**.
- Tracking: Placed › Accepted › Shipped › Delivered with full history and tracking number.
- Rate & review the product **and** the seller after delivery (verified purchases only).
- Real-time chat with sellers (Socket.IO) with unread badges.

**Payments (Phase 1 – buyer pays seller directly)**

- Each seller chooses what they accept and saves their account details in Shop Profile.
- **Cash on Delivery** – default; marked paid automatically on delivery.
- **JazzCash / EasyPaisa / Bank Transfer** – checkout shows the seller's account; buyer pays and
  enters the transaction ID (at checkout or later); the seller confirms it.
- **Debit/Credit Card** – shown as "Coming soon" (needs a payment gateway; see Phase 2).

**Admin**

- New products wait for approval (`REQUIRE_PRODUCT_APPROVAL=true`); approve / reject with reason /
  remove; feature on homepage.
- Block users (also hides their shop), make/remove admins.
- Verify or suspend shops (suspended shops' products disappear from the store).
- Category tree (2 levels) with emoji or image; homepage banners.

---

## Categories — where to add them

- **Admin panel › Categories** (`/admin/categories`): add, edit, hide or delete categories
  (2 levels: category › sub-category). The **Seller requests** tab lists categories sellers asked
  for — approve (it appears in the product form at once) or reject with a reason.
- **Add Product form › Category section**: pick the main category, then the sub-category.
  If it is missing, sellers press **Request a new category**; admins press **Add new category**
  and it is created and selected right away.
- `npm run seed` loads a ready-made set of categories for a fresh database.

## Project structure

Each feature is a module with its own model, validation, controller(s) and routes.

```
server/src/
  index.js                 starts the API (creates the first admin from .env)
  app.js                   express app: security headers, CORS, body limit, sanitising, rate limits
  routes.js                mounts every module's routes under /api
  config/                  env (with production safety checks), db, paths
  constants/
    enums.js               every fixed value: ROLES, ORDER_STATUS, PAYMENT_METHOD, LIMITS…
    messages.js            shared user-facing messages
  middlewares/             auth (JWT + roles), security, upload (image checks), errors
  modules/
    auth/                  register, OTP, login, password reset   (+ sms/ providers)
    users/                 user model, cart & wishlist data
    shops/                 seller shop, shop page, seller dashboard stats/earnings
    categories/            category tree, seller requests, admin management
    products/              catalog (public), seller products, admin approvals
    cart/                  cart and wishlist
    orders/                checkout (one order per seller), buyer and seller order actions
    reviews/               reviews after delivery, rating totals
    chat/                  buyer ↔ seller messages
    banners/               homepage banners (admin)
    admin/                 overview stats, users, shops, all orders
    home/                  /home, /meta, /health
    uploads/               image upload endpoint
  realtime/socket.js       live chat + order notifications
  utils/                   AppError, validators, pagination
  seed/                    demo data

client/src/                React + Vite + MUI (all components are .js files)
  main.js                  providers (theme, auth, socket)
  app/                     App.js (all routes), Guards.js, theme.js (brand colours, fonts)
  constants/
    enums.js               same values as the server enums
    labels.js              text and colours for each status, password rule, cities
  layouts/                 main layout, navbar (mega menu, live search, mobile drawer), dashboard layout
  components/              shared UI: ui.js, ImageUploader, Logo
  features/
    auth/  catalog/  cart/  orders/  chat/  account/  help/
    seller/                dashboard, orders, earnings, shop; products/ (form + CategorySection)
    admin/                 overview, products, users, shops, orders, banners; categories/
  api/  context/  hooks/  utils/
```

Use the enums instead of typing raw strings, e.g. `order.status === ORDER_STATUS.SHIPPED`.

## Code style

[Prettier](https://prettier.io) formats the whole project (settings in `.prettierrc.json`).

```bash
npm run format         # format every file
npm run format:check   # check only (use in CI)
```

Install the Prettier extension in VS Code and turn on "Format on Save" to keep files formatted.

## Security (built in)

- Passwords: bcrypt (12 rounds); at least 8 characters with a letter and a number.
- Login: locked for 15 minutes after 8 wrong passwords; same error for unknown accounts.
- Sessions: JWT pinned to HS256; changing the password or "log out everywhere" revokes old tokens;
  blocked users are signed out at once.
- OTP: stored as a hash, 5 tries per code, 5 codes per hour per number, answers never reveal
  whether a phone number has an account.
- Input: MongoDB operator / prototype-pollution keys stripped, strict validation of every field,
  200 KB body limit, safe query parser.
- Uploads: only real JPG/PNG/WebP/GIF files (checked by file signature), 5 MB, served with
  `nosniff` and a sandbox policy.
- Rate limits on login, OTP, checkout, chat, uploads and the API overall; helmet security headers
  with a Content-Security-Policy.
- Data exposure: shop pages never show payment accounts; order pages are visible only to the
  buyer, the seller and admins; prices always come from the database at checkout.
- Production refuses to start with the default `JWT_SECRET` or admin password.

## Production

```bash
npm run build          # builds client/dist
NODE_ENV=production npm start
```

In production the API also serves the React build, so one Node process runs the whole site.
Set a long random `JWT_SECRET`, `CLIENT_URL` to your domain, and back up `server/uploads/`
(or move images to Cloudinary/S3 – only `server/src/middlewares/upload.middleware.js` changes).

## Phase 2 ideas (when the platform becomes paid)

- Paid plans: raise `FREE_LISTING_LIMIT` per plan (add `plan` to Shop and read it in
  `server/src/modules/products/seller-product.controller.js → assertUnderLimit`).
- Commission: add a `commission` field to Order at checkout; earnings page already separates totals.
- Online card / wallet payments through a gateway (JazzCash/EasyPaisa merchant APIs, PayFast, Stripe)
  with the platform collecting and paying out sellers.
