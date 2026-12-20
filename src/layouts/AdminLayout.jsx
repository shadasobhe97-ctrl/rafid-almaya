import React, { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react'
import { useApp } from '../context/AppContext'
import ConfirmModal from '../components/ui/ConfirmModal'
import NotificationBell from '../components/ui/NotificationBell'
import rafidLogo from '../assets/rafid-logo.png'

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const { applications, logoutAdmin } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const newCount = applications.filter((a) => a.status === 'NEW').length

  const navItems = [
    { to: '/admin', label: 'الرئيسية', icon: LayoutDashboard, end: true },
    {
      to: '/admin/applications',
      label: 'طلبات الخريجين',
      icon: Users,
      badge: newCount > 0 ? newCount : null,
    },
    { to: '/admin/reports', label: 'التقارير', icon: FileSpreadsheet },
    { to: '/admin/settings', label: 'المحلات والجامعات', icon: Settings },
  ]

  const currentTitle = location.pathname.startsWith('/admin/applications')
    ? 'طلبات الخريجين'
    : location.pathname.startsWith('/admin/reports')
    ? 'التقارير'
    : location.pathname.startsWith('/admin/settings')
    ? 'المحلات والجامعات'
    : 'الإحصائيات'

  const handleConfirmLogout = async () => {
    setLogoutOpen(false)
    setSidebarOpen(false)
    await logoutAdmin()
    navigate('/admin/login', { replace: true })
  }

  const SidebarContent = ({ onLinkClick }) => (
    <div className="flex flex-col h-full">
      {/* رأس القائمة الجانبية بارتفاع مطابق تماماً للهيدر (h-16) */}
      <div className="h-16 px-5 border-b border-[#E5EAE2] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <img
            src={rafidLogo}
            alt="رافد"
            className="h-9 w-auto object-contain mix-blend-multiply select-none"
          />
          <span className="text-xs font-extrabold text-[#173D32] border-r border-[#E5EAE2] pr-2.5">
            إدارة البلدية
          </span>
        </div>

        {onLinkClick && (
          <button
            type="button"
            onClick={onLinkClick}
            className="lg:hidden p-1.5 rounded-full text-[#7C8980] hover:bg-[#F7F8F3] cursor-pointer"
            aria-label="إغلاق القائمة"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* روابط القائمة الجانبية */}
      <nav className="flex-1 p-3.5 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onLinkClick}
              className={({ isActive }) =>
                `flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-bold transition-colors ${
                  isActive
                    ? 'bg-[#173D32] text-white'
                    : 'text-[#7C8980] hover:bg-[#E7EEE4]/70 hover:text-[#173D32]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-[#FFD60A]' : ''}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                        isActive
                          ? 'bg-[#FFD60A] text-[#173D32]'
                          : 'bg-[#E7EEE4] text-[#173D32]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      {/* زر تسجيل الخروج فقط بدون بطاقات إضافية */}
      <div className="p-4 border-t border-[#E5EAE2]">
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full bg-[#F7F8F3] hover:bg-rose-50 text-[#7C8980] hover:text-rose-700 border border-[#E5EAE2] hover:border-rose-200 text-xs font-bold transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F7F8F3] text-[#1D2923] flex" dir="rtl">
      {/* القائمة الجانبية الثابتة على سطح المكتب */}
      <aside className="hidden lg:block print:hidden w-60 shrink-0 bg-white border-l border-[#E5EAE2] sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* قائمة جانبية منزلقة للموبايل والتابلت */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden print:hidden bg-[#173D32]/35 backdrop-blur-xs flex"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="w-68 max-w-[85vw] bg-white h-full shadow-2xl border-l border-[#E5EAE2]"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent onLinkClick={() => setSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* المنطقة الرئيسية للمحتوى */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* شريط علوي بنفس ارتفاع رأس القائمة الجانبية بالضبط (h-16) */}
        <header className="sticky top-0 z-30 print:hidden bg-white/95 backdrop-blur-md border-b border-[#E5EAE2] h-16 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-full text-[#173D32] hover:bg-[#E7EEE4] transition-colors cursor-pointer"
              aria-label="فتح القائمة الجانبية"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-[#173D32] truncate">
              {currentTitle}
            </h1>
          </div>

          <NotificationBell />
        </header>

        {/* محتوى الصفحة الإدارية */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* تأكيد تسجيل الخروج من لوحة الإدارة */}
      <ConfirmModal
        open={logoutOpen}
        title="تسجيل الخروج"
        message="هل أنت متأكد من تسجيل الخروج من لوحة الإدارة؟"
        confirmLabel="نعم، خروج"
        cancelLabel="تراجع"
        danger
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </div>
  )
}
