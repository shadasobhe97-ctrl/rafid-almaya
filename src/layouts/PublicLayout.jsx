import React, { useState, useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X, LogOut, Phone, Mail, MapPin, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import ConfirmModal from '../components/ui/ConfirmModal'
import NotificationBell from '../components/ui/NotificationBell'
import rafidLogo from '../assets/rafid-logo.png'

export default function PublicLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const { currentUser, logoutGraduate } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const isHomePage = location.pathname === '/'

  // تتبع القسم الظاهر حالياً أثناء التمرير للزائر فقط
  useEffect(() => {
    if (!isHomePage || currentUser) {
      setActiveSection(null)
      return
    }

    const updateActiveSection = () => {
      const scrollY = window.scrollY
      const viewportHeight = window.innerHeight
      const docHeight = document.documentElement.scrollHeight

      const stepsEl = document.getElementById('steps')
      const faqEl = document.getElementById('faq')

      if (scrollY + viewportHeight >= docHeight - 60) {
        setActiveSection('faq')
        return
      }

      const triggerPoint = viewportHeight * 0.4

      if (faqEl && faqEl.getBoundingClientRect().top <= triggerPoint) {
        setActiveSection('faq')
      } else if (stepsEl && stepsEl.getBoundingClientRect().top <= triggerPoint) {
        setActiveSection('steps')
      } else {
        setActiveSection('home')
      }
    }

    updateActiveSection()
    window.addEventListener('scroll', updateActiveSection, { passive: true })
    window.addEventListener('resize', updateActiveSection, { passive: true })

    return () => {
      window.removeEventListener('scroll', updateActiveSection)
      window.removeEventListener('resize', updateActiveSection)
    }
  }, [isHomePage, currentUser])

  const confirmLogout = async () => {
    setLogoutModalOpen(false)
    setMenuOpen(false)
    await logoutGraduate()
    navigate('/', { replace: true })
  }

  const handleGoHome = () => {
    setMenuOpen(false)
    if (currentUser) {
      navigate('/dashboard')
      return
    }
    if (isHomePage) {
      setActiveSection('home')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      navigate('/')
    }
  }

  const scrollToSection = (sectionId) => {
    setMenuOpen(false)
    if (!isHomePage) {
      navigate(`/#${sectionId}`)
      return
    }
    setActiveSection(sectionId)
    const el = document.getElementById(sectionId)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const desktopNavClass = (sectionKey) =>
    `transition-colors cursor-pointer ${activeSection === sectionKey
      ? 'text-[#173D32] font-extrabold'
      : 'text-[#7C8980] font-medium hover:text-[#173D32]'
    }`

  const mobileNavClass = (sectionKey) =>
    `w-full text-right block px-4 py-2.5 rounded-2xl text-sm transition-colors ${activeSection === sectionKey
      ? 'bg-[#E7EEE4] text-[#173D32] font-extrabold'
      : 'text-[#7C8980] font-semibold hover:bg-[#F7F8F3] hover:text-[#173D32]'
    }`

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F3] text-[#1D2923]" dir="rtl">
      {/* شريط علوي عائم ونظيف */}
      <header className="sticky top-3 z-40 px-4 sm:px-6 pointer-events-none">
        <div className="max-w-5xl mx-auto pointer-events-auto">
          <div className="bg-white/95 backdrop-blur-md border border-[#E5EAE2] rounded-full shadow-xs px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
            {/* شعار روافد */}
            <button
              type="button"
              onClick={handleGoHome}
              className="flex items-center shrink-0 cursor-pointer"
              aria-label="منظومة روافد"
            >
              <img
                src={rafidLogo}
                alt="روافد"
                className="h-10 sm:h-11 w-auto object-contain mix-blend-multiply select-none"
              />
            </button>

            {currentUser ? (
              /* وضع الخريج المسجّل: جرس الإشعارات + زر تسجيل الخروج */
              <div className="flex items-center gap-2">
                <NotificationBell />
                <button
                  type="button"
                  onClick={() => setLogoutModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs sm:text-sm font-bold bg-[#F7F8F3] hover:bg-rose-50 text-[#1D2923] hover:text-rose-700 border border-[#E5EAE2] hover:border-rose-200 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>تسجيل الخروج</span>
                </button>
              </div>
            ) : (
              /* وضع الزائر: روابط الصفحة الرئيسية + دخول وسجل الآن */
              <>
                <nav className="hidden md:flex items-center gap-7 text-sm">
                  <button
                    type="button"
                    onClick={handleGoHome}
                    className={desktopNavClass('home')}
                  >
                    الرئيسية
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('steps')}
                    className={desktopNavClass('steps')}
                  >
                    خطوات التسجيل
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollToSection('faq')}
                    className={desktopNavClass('faq')}
                  >
                    الأسئلة الشائعة
                  </button>
                </nav>

                <div className="hidden md:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-4 py-2 rounded-full text-sm font-semibold text-[#1D2923] hover:bg-[#F7F8F3] transition-colors"
                  >
                    دخول
                  </Link>
                  <Link
                    to="/signup"
                    className="px-5 py-2 rounded-full text-sm font-bold bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] transition-colors"
                  >
                    سجّل الآن
                  </Link>
                </div>

                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="md:hidden p-2 rounded-full text-[#173D32] hover:bg-[#E7EEE4] transition-colors"
                  aria-label="فتح القائمة"
                >
                  {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </button>
              </>
            )}
          </div>

          {/* قائمة الموبايل للزائر فقط */}
          {!currentUser && menuOpen && (
            <div className="md:hidden mt-2 bg-white border border-[#E5EAE2] rounded-3xl p-4 space-y-1.5 shadow-lg">
              <button
                type="button"
                onClick={handleGoHome}
                className={mobileNavClass('home')}
              >
                الرئيسية
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('steps')}
                className={mobileNavClass('steps')}
              >
                خطوات التسجيل
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('faq')}
                className={mobileNavClass('faq')}
              >
                الأسئلة الشائعة
              </button>

              <div className="pt-3 mt-2 border-t border-[#E5EAE2] flex flex-col gap-2">
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-full text-sm font-bold bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32]"
                >
                  سجّل الآن
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="w-full text-center px-4 py-2.5 rounded-full text-sm font-semibold text-[#173D32] bg-[#E7EEE4]"
                >
                  تسجيل الدخول
                </Link>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* محتوى الصفحات */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* التذييل */}
      {currentUser ? (
        <footer className="py-6 text-center text-xs text-[#7C8980]">
          © {new Date().getFullYear()} منظومة روافد — بلدية الماية
        </footer>
      ) : (
        <footer className="bg-white border-t border-[#E5EAE2] mt-16">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
              <div className="space-y-3">
                <img
                  src={rafidLogo}
                  alt="روافد"
                  className="h-11 w-auto object-contain mix-blend-multiply select-none"
                />
                <p className="text-[#7C8980] leading-relaxed text-xs sm:text-sm">
                  المنظومة الرقمية لحصر وتنظيم بيانات خريجي بلدية الماية.
                </p>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-bold text-[#173D32]">التواصل مع البلدية</h3>
                <ul className="space-y-2 text-[#7C8980] text-xs sm:text-sm">
                  <li className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#173D32] shrink-0" />
                    <span>مقر المجلس البلدي - الماية، ليبيا</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#173D32] shrink-0" />
                    <span dir="ltr">+218 21 000 0000</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#173D32] shrink-0" />
                    <span>rafid@almaya.gov.ly</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-bold text-[#173D32]">روابط سريعة</h3>
                <ul className="space-y-2 text-[#7C8980] text-xs sm:text-sm">
                  <li>
                    <Link to="/signup" className="hover:text-[#173D32] transition-colors">
                      إنشاء حساب جديد
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className="hover:text-[#173D32] transition-colors">
                      متابعة حالة الطلب
                    </Link>
                  </li>
                  <li className="pt-1">
                    <a
                      href="https://rafid-almaya-admin.web.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#173D32] hover:opacity-80 font-semibold transition-opacity"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>بوابة إدارة البلدية</span>
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E5EAE2] text-center sm:text-right text-xs text-[#7C8980]">
              © {new Date().getFullYear()} منظومة روافد — بلدية الماية. جميع الحقوق محفوظة.
            </div>
          </div>
        </footer>
      )}

      {/* نافذة تأكيد تسجيل الخروج */}
      <ConfirmModal
        open={logoutModalOpen}
        title="تأكيد تسجيل الخروج"
        message="هل أنت متأكد من رغبتك في تسجيل الخروج والعودة إلى الشاشة الرئيسية؟"
        confirmLabel="نعم، تسجيل الخروج"
        cancelLabel="تراجع"
        danger
        onConfirm={confirmLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />
    </div>
  )
}
