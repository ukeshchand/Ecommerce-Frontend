/* Route config, not a component module: Fast Refresh does not apply here. */
/* eslint-disable react-refresh/only-export-components */
import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import MainLayout from '../layouts/MainLayout';
import ProtectedRoute from '../components/common/ProtectedRoute';
import RouteError from '../components/common/RouteError';

/* Storefront pages (lazy, split per route) */
const HomePage = lazy(() => import('../pages/HomePage'));
const ProductsPage = lazy(() => import('../pages/ProductsPage'));
const ProductDetailsPage = lazy(() => import('../pages/ProductDetailsPage'));
const CategoriesPage = lazy(() => import('../pages/CategoriesPage'));
const CategoryDetailPage = lazy(() => import('../pages/CategoryDetailPage'));
const ContentPage = lazy(() => import('../pages/ContentPage'));
const AboutPage = lazy(() => import('../pages/AboutPage'));
const ContactPage = lazy(() => import('../pages/ContactPage'));
const FarmPage = lazy(() => import('../pages/FarmPage'));
const QualityPage = lazy(() => import('../pages/QualityPage'));
const CartPage = lazy(() => import('../pages/CartPage'));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage'));
const OrderSuccessPage = lazy(() => import('../pages/OrderSuccessPage'));
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/PasswordPages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('../pages/PasswordPages').then((m) => ({ default: m.ResetPasswordPage })));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));
const AccountLayout = lazy(() => import('../pages/account/AccountLayout'));
const ProfilePage = lazy(() => import('../pages/account/ProfilePage'));
const OrdersPage = lazy(() => import('../pages/account/OrdersPage'));
const OrderDetailPage = lazy(() => import('../pages/account/OrderDetailPage'));
const AddressesPage = lazy(() => import('../pages/account/AddressesPage'));
const SecurityPage = lazy(() => import('../pages/account/SecurityPage'));

/* Admin (separate chunk; its auth provider is mounted only here) */
const AdminRoot = lazy(() => import('../layouts/AdminRoot'));
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage'));
const AdminForgotPasswordPage = lazy(() => import('../pages/admin/AdminPasswordPages').then((m) => ({ default: m.AdminForgotPasswordPage })));
const AdminResetPasswordPage = lazy(() => import('../pages/admin/AdminPasswordPages').then((m) => ({ default: m.AdminResetPasswordPage })));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage'));
const AdminProductsPage = lazy(() => import('../pages/admin/AdminProductsPage'));
const AdminProductFormPage = lazy(() => import('../pages/admin/AdminProductFormPage'));
const AdminOrdersPage = lazy(() => import('../pages/admin/AdminOrdersPage'));
const AdminOrderDetailPage = lazy(() => import('../pages/admin/AdminOrderDetailPage'));
const AdminPaymentsPage = lazy(() => import('../pages/admin/AdminPaymentsPage'));
const AdminCustomersPage = lazy(() => import('../pages/admin/AdminCustomersPage'));
const AdminCustomerDetailPage = lazy(() => import('../pages/admin/AdminCustomerDetailPage'));
const AdminBannersPage = lazy(() => import('../pages/admin/AdminBannersPage'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage'));
const AdminProfilePage = lazy(() => import('../pages/admin/AdminProfilePage'));

const guard = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'products', element: <ProductsPage /> },
      { path: 'products/:slug', element: <ProductDetailsPage /> },
      { path: 'categories', element: <CategoriesPage /> },
      { path: 'categories/:slug', element: <CategoryDetailPage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'contact', element: <ContactPage /> },
      { path: 'privacy-policy', element: <ContentPage key="privacyPolicy" pageKey="privacyPolicy" /> },
      { path: 'terms', element: <ContentPage key="termsAndConditions" pageKey="termsAndConditions" /> },
      { path: 'our-farm', element: <FarmPage /> },
      { path: 'quality-hygiene', element: <QualityPage /> },
      { path: 'policies', element: <Navigate to="/privacy-policy" replace /> },
      { path: 'track-order', element: <Navigate to="/account/orders" replace /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: guard(<CheckoutPage />) },
      { path: 'order-success/:orderNumber', element: guard(<OrderSuccessPage />) },
      { path: 'login', element: <LoginPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'forgot-password', element: <ForgotPasswordPage /> },
      { path: 'reset-password', element: <ResetPasswordPage /> },
      {
        path: 'account',
        element: guard(<AccountLayout />),
        children: [
          { index: true, element: <ProfilePage /> },
          { path: 'orders', element: <OrdersPage /> },
          { path: 'orders/:orderNumber', element: <OrderDetailPage /> },
          { path: 'addresses', element: <AddressesPage /> },
          { path: 'security', element: <SecurityPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/admin',
    element: <AdminRoot />,
    errorElement: <RouteError />,
    children: [
      { path: 'login', element: <AdminLoginPage /> },
      { path: 'forgot-password', element: <AdminForgotPasswordPage /> },
      { path: 'reset-password', element: <AdminResetPasswordPage /> },
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminDashboardPage /> },
          { path: 'categories', element: <AdminCategoriesPage /> },
          { path: 'products', element: <AdminProductsPage /> },
          { path: 'products/new', element: <AdminProductFormPage /> },
          { path: 'products/:id', element: <AdminProductFormPage /> },
          { path: 'orders', element: <AdminOrdersPage /> },
          { path: 'orders/:id', element: <AdminOrderDetailPage /> },
          { path: 'payments', element: <AdminPaymentsPage /> },
          { path: 'customers', element: <AdminCustomersPage /> },
          { path: 'customers/:id', element: <AdminCustomerDetailPage /> },
          { path: 'banners', element: <AdminBannersPage /> },
          { path: 'settings', element: <AdminSettingsPage /> },
          { path: 'profile', element: <AdminProfilePage /> },
          { path: '*', element: <Navigate to="/admin" replace /> },
        ],
      },
    ],
  },
]);

