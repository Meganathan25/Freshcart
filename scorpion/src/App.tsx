// src/App.tsx
import { Routes, Route, Navigate } from "react-router-dom";

import NotFound from "./pages/NotFound";

// Admin Pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminBanners from "./pages/admin/AdminBanners";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminDrivers from "./pages/admin/AdminDrivers";
import AdminTracking from "./pages/admin/AdminTracking";

// Store Pages
import StoreProducts from "./pages/store/StoreProducts";
import StoreCategories from "./pages/store/StoreCategories";
import CategoryProducts from "./pages/store/CategoryProducts";
import Cart from "./pages/store/Cart";
import Checkout from "./pages/store/Checkout";
import Orders from "./pages/store/Orders";
import OrderDetails from "./pages/store/OrderDetails";
import StoreAuth from "./pages/store/StoreAuth";
import Profile from "./pages/store/Profile";
import SavedAddresses from "./pages/store/SavedAddresses";
import Notifications from "./pages/store/Notifications";

// Driver
import DriverApp from "./pages/driver/DriverApp";

import { ProtectedRoute } from "@/components/admin/ProtectedRoute";

const App = () => (
  <Routes>
    {/* Default entry */}
    <Route path="/" element={<Navigate to="/shop/auth" replace />} />

    {/* PUBLIC AUTH */}
    <Route path="/shop/auth" element={<StoreAuth />} />

    {/* ---------------- STORE (CUSTOMER ONLY) ---------------- */}
    <Route
      path="/shop"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <StoreProducts />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/products"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <StoreProducts />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/categories"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <StoreCategories />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/category/:id"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <CategoryProducts />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/cart"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <Cart />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/checkout"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <Checkout />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/orders"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <Orders />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/order/:id"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <OrderDetails />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/profile"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <Profile />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/addresses"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <SavedAddresses />
        </ProtectedRoute>
      }
    />
    <Route
      path="/shop/notifications"
      element={
        <ProtectedRoute allowedRoles={["customer"]}>
          <Notifications />
        </ProtectedRoute>
      }
    />

    {/* ---------------- DRIVER (DRIVER ONLY) ---------------- */}
    <Route
      path="/driver"
      element={
        <ProtectedRoute allowedRoles={["driver"]} requireDriver>
          <DriverApp />
        </ProtectedRoute>
      }
    />

    {/* ---------------- ADMIN ---------------- */}
    <Route path="/admin/login" element={<AdminLogin />} />

    <Route
      path="/admin"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminDashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/products"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminProducts />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/categories"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminCategories />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/banners"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminBanners />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/orders"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminOrders />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/customers"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminCustomers />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/drivers"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminDrivers />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin/tracking"
      element={
        <ProtectedRoute allowedRoles={["admin"]} requireAdmin>
          <AdminTracking />
        </ProtectedRoute>
      }
    />

    {/* 404 */}
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default App;