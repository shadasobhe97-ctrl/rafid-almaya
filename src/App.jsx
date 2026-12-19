import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import PublicLayout from './layouts/PublicLayout'
import HomePage from './pages/public/HomePage'
import SignupPage from './pages/public/SignupPage'
import LoginPage from './pages/public/LoginPage'
import ApplyPage from './pages/public/ApplyPage'
import ApplySuccessPage from './pages/public/ApplySuccessPage'
import GraduateDashboardPage from './pages/public/GraduateDashboardPage'
import ComingSoonPage from './components/ui/ComingSoonPage'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [pathname, hash])
  return null
}

// صفحات الزوار فقط (إذا كان الخريج مسجّل دخول، يُوجَّه مباشرة إلى ملفه الشخصي ولا يعود للخلف)
function GuestOnlyRoute({ children, redirectIfNoApp = '/dashboard' }) {
  const { currentUser, currentUserApplication } = useApp()
  if (currentUser) {
    const target = currentUserApplication ? '/dashboard' : redirectIfNoApp
    return <Navigate to={target} replace />
  }
  return children
}

// صفحات الخريج المسجّل فقط
function GraduateOnlyRoute({ children }) {
  const { currentUser } = useApp()
  if (!currentUser) {
    return <Navigate to="/" replace />
  }
  return children
}

function AppRoutes() {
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

      {/* القسم الثاني: بوابة إدارة البلدية (ستُبنى بشكل منفصل تماماً في المراحل 5-7) */}
      <Route
        path="/admin/login"
        element={
          <div className="min-h-screen bg-[#F7F8F3] flex items-center justify-center" dir="rtl">
            <ComingSoonPage title="دخول إدارة بلدية الماية" phase="المرحلة 5 (القسم الثاني)" />
          </div>
        }
      />
      <Route path="/admin/*" element={<Navigate to="/admin/login" replace />} />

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
      </BrowserRouter>
    </AppProvider>
  )
}
