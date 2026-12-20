import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import PublicLayout from './layouts/PublicLayout'
import AdminLayout from './layouts/AdminLayout'
import HomePage from './pages/public/HomePage'
import SignupPage from './pages/public/SignupPage'
import LoginPage from './pages/public/LoginPage'
import ApplyPage from './pages/public/ApplyPage'
import ApplySuccessPage from './pages/public/ApplySuccessPage'
import GraduateDashboardPage from './pages/public/GraduateDashboardPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import AdminOverviewPage from './pages/admin/AdminOverviewPage'
import AdminApplicationsPage from './pages/admin/AdminApplicationsPage'
import AdminApplicationDetailsPage from './pages/admin/AdminApplicationDetailsPage'
import AdminReportsPage from './pages/admin/AdminReportsPage'
import AdminSettingsPage from './pages/admin/AdminSettingsPage'
import NotificationToast from './components/ui/NotificationToast'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [pathname, hash])
  return null
}

function GuestOnlyRoute({ children, redirectIfNoApp = '/dashboard' }) {
  const { currentUser, currentUserApplication } = useApp()
  if (currentUser) {
    const target = currentUserApplication ? '/dashboard' : redirectIfNoApp
    return <Navigate to={target} replace />
  }
  return children
}

function GraduateOnlyRoute({ children }) {
  const { currentUser } = useApp()
  if (!currentUser) {
    return <Navigate to="/" replace />
  }
  return children
}

function AdminOnlyRoute({ children }) {
  const { isAdminLoggedIn } = useApp()
  if (!isAdminLoggedIn) {
    return <Navigate to="/admin/login" replace />
  }
  return children
}

const isDedicatedAdminHost =
  typeof window !== 'undefined' && window.location.hostname.includes('rafid-almaya-admin')

function AppRoutes() {
  const { authReady } = useApp()

  if (!authReady) {
    return (
      <div
        className="min-h-screen bg-[#F7F8F3] flex flex-col items-center justify-center gap-3 text-[#173D32]"
        dir="rtl"
      >
        <div className="w-9 h-9 rounded-full border-3 border-[#E7EEE4] border-t-[#173D32] animate-spin" />
        <span className="text-xs font-bold text-[#7C8980]">جاري التحميل...</span>
      </div>
    )
  }

  // على رابط الإدارة المستقل (rafid-almaya-admin.web.app): فتح لوحة الإدارة مباشرة
  if (isDedicatedAdminHost) {
    return (
      <Routes>
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route
          path="/admin"
          element={
            <AdminOnlyRoute>
              <AdminLayout />
            </AdminOnlyRoute>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="applications" element={<AdminApplicationsPage />} />
          <Route path="applications/:id" element={<AdminApplicationDetailsPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      {/* القسم الأول: بوابة الخريجين */}
      <Route element={<PublicLayout />}>
        <Route
          path="/"
          element={
            <GuestOnlyRoute>
              <HomePage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/signup"
          element={
            <GuestOnlyRoute redirectIfNoApp="/apply">
              <SignupPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <LoginPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/apply"
          element={
            <GraduateOnlyRoute>
              <ApplyPage />
            </GraduateOnlyRoute>
          }
        />
        <Route
          path="/apply/success"
          element={
            <GraduateOnlyRoute>
              <ApplySuccessPage />
            </GraduateOnlyRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <GraduateOnlyRoute>
              <GraduateDashboardPage />
            </GraduateOnlyRoute>
          }
        />
      </Route>

      {/* القسم الثاني: بوابة إدارة بلدية الماية */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route
        path="/admin"
        element={
          <AdminOnlyRoute>
            <AdminLayout />
          </AdminOnlyRoute>
        }
      >
        <Route index element={<AdminOverviewPage />} />
        <Route path="applications" element={<AdminApplicationsPage />} />
        <Route path="applications/:id" element={<AdminApplicationDetailsPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppRoutes />
        <NotificationToast />
      </BrowserRouter>
    </AppProvider>
  )
}
