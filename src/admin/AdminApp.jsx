import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AdminAuthProvider } from './context/AdminAuthContext'
import { AdminUIProvider } from './context/AdminUIContext'
import ProtectedAdminRoute from './layouts/ProtectedAdminRoute'
import AdminLayout from './layouts/AdminLayout'
import AdminLoginPage from './pages/AdminLoginPage'
import AdminDashboardPage from './pages/AdminDashboardPage'
import AdminProductsPage from './pages/AdminProductsPage'
import AdminProductFormPage from './pages/AdminProductFormPage'
import AdminCategoriesPage from './pages/AdminCategoriesPage'
import AdminInventoryPage from './pages/AdminInventoryPage'
import AdminAnalyticsPage from './pages/AdminAnalyticsPage'
import AdminOrdersPage from './pages/AdminOrdersPage'
import AdminCustomersPage from './pages/AdminCustomersPage'
import AdminPaymentsShippingPage from './pages/AdminPaymentsShippingPage'
import AdminReturnsPage from './pages/AdminReturnsPage'
import AdminCouponsPage from './pages/AdminCouponsPage'
import AdminReviewsPage from './pages/AdminReviewsPage'
import AdminContentPage from './pages/AdminContentPage'
import AdminRolesPage from './pages/AdminRolesPage'
import AdminReportsPage from './pages/AdminReportsPage'
import AdminNotificationsPage from './pages/AdminNotificationsPage'
import AdminActivityLogsPage from './pages/AdminActivityLogsPage'
import AdminProfilePage from './pages/AdminProfilePage'
import AdminSettingsPage from './pages/AdminSettingsPage'
import AdminNotFoundPage from './pages/AdminNotFoundPage'

import './styles/adminTheme.css'
import './styles/adminLayout.css'
import './styles/adminComponents.css'
import './styles/adminPages.css'

function AdminApp() {
  return (
    <AdminAuthProvider>
      <AdminUIProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3200,
            style: {
              borderRadius: '14px',
              background: '#ffffff',
              color: '#172554',
              border: '1px solid rgba(191, 219, 254, 0.9)',
              boxShadow: '0 16px 36px rgba(15, 23, 42, 0.14)',
              padding: '12px 16px',
              fontSize: '13px',
              fontWeight: 600,
            },
            success: {
              iconTheme: { primary: '#2563eb', secondary: '#ffffff' },
            },
            error: {
              iconTheme: { primary: '#dc2626', secondary: '#ffffff' },
            },
          }}
        />
        <BrowserRouter>
          <Routes>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="products" element={<AdminProductsPage />} />
              <Route path="products/add" element={<AdminProductFormPage />} />
              <Route path="products/edit/:id" element={<AdminProductFormPage />} />
              <Route path="categories" element={<AdminCategoriesPage />} />
              <Route path="inventory" element={<AdminInventoryPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="payments-shipping" element={<AdminPaymentsShippingPage />} />
              <Route path="returns" element={<AdminReturnsPage />} />
              <Route path="coupons" element={<AdminCouponsPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="content" element={<AdminContentPage />} />
              <Route path="roles" element={<AdminRolesPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="notifications" element={<AdminNotificationsPage />} />
              <Route path="activity-logs" element={<AdminActivityLogsPage />} />
              <Route path="profile" element={<AdminProfilePage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
              <Route path="*" element={<AdminNotFoundPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AdminUIProvider>
    </AdminAuthProvider>
  )
}

export default AdminApp
