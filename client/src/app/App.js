import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Layout from '../layouts/MainLayout';
import { GuestOnly, RequireAuth } from './Guards';
import { PageLoader } from '../components/ui';

import Home from '../features/catalog/HomePage';
import Search from '../features/catalog/SearchPage';
import ProductDetail from '../features/catalog/ProductDetailPage';
import ShopPage from '../features/catalog/ShopPage';
import Help from '../features/help/HelpPage';
import NotFound from '../features/help/NotFoundPage';
import Login from '../features/auth/LoginPage';
import Register from '../features/auth/RegisterPage';
import VerifyOtp from '../features/auth/VerifyOtpPage';
import ForgotPassword from '../features/auth/ForgotPasswordPage';
import Cart from '../features/cart/CartPage';
import Checkout from '../features/cart/CheckoutPage';
import Orders from '../features/orders/OrdersPage';
import OrderDetail from '../features/orders/OrderDetailPage';
import Wishlist from '../features/cart/WishlistPage';
import Messages from '../features/chat/MessagesPage';
import Account from '../features/account/AccountPage';

const SellerOnboarding = lazy(() => import('../features/seller/OnboardingPage'));
const SellerLayout = lazy(() => import('../features/seller/SellerLayout'));
const SellerDashboard = lazy(() => import('../features/seller/SellerDashboardPage'));
const SellerProducts = lazy(() => import('../features/seller/products/SellerProductsPage'));
const ProductForm = lazy(() => import('../features/seller/products/ProductFormPage'));
const SellerOrders = lazy(() => import('../features/seller/SellerOrdersPage'));
const SellerOrderDetail = lazy(() => import('../features/seller/SellerOrderDetailPage'));
const Earnings = lazy(() => import('../features/seller/EarningsPage'));
const ShopSettings = lazy(() => import('../features/seller/ShopSettingsPage'));

const AdminLayout = lazy(() => import('../features/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('../features/admin/AdminDashboardPage'));
const AdminProducts = lazy(() => import('../features/admin/AdminProductsPage'));
const AdminUsers = lazy(() => import('../features/admin/UsersPage'));
const AdminShops = lazy(() => import('../features/admin/ShopsPage'));
const AdminOrders = lazy(() => import('../features/admin/AdminOrdersPage'));
const AdminCategories = lazy(() => import('../features/admin/categories/CategoriesPage'));
const AdminBanners = lazy(() => import('../features/admin/BannersPage'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="search" element={<Search />} />
          <Route path="product/:slug" element={<ProductDetail />} />
          <Route path="shop/:slug" element={<ShopPage />} />
          <Route path="help" element={<Help />} />

          <Route element={<GuestOnly />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="verify" element={<VerifyOtp />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
          </Route>

          <Route element={<RequireAuth />}>
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={<Checkout />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="wishlist" element={<Wishlist />} />
            <Route path="messages" element={<Messages />} />
            <Route path="messages/:id" element={<Messages />} />
            <Route path="account" element={<Account />} />
            <Route path="seller/onboarding" element={<SellerOnboarding />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route element={<RequireAuth role="seller" />}>
          <Route path="seller" element={<SellerLayout />}>
            <Route index element={<SellerDashboard />} />
            <Route path="products" element={<SellerProducts />} />
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="orders" element={<SellerOrders />} />
            <Route path="orders/:id" element={<SellerOrderDetail />} />
            <Route path="earnings" element={<Earnings />} />
            <Route path="shop" element={<ShopSettings />} />
          </Route>
        </Route>

        <Route element={<RequireAuth role="admin" />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="products" element={<AdminProducts />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="shops" element={<AdminShops />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="banners" element={<AdminBanners />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
