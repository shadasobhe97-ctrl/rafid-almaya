import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import rafidLogo from '../../assets/rafid-logo.png'

export default function LoginPage() {
  const { loginGraduate } = useApp()
  const navigate = useNavigate()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  // وضع استعادة كلمة المرور البسيط
  const [forgotMode, setForgotMode] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    if (!identifier.trim() || !password) {
      setError('أدخل البريد الإلكتروني أو الهاتف وكلمة المرور')
      return
    }

    const res = loginGraduate({ identifier, password })
    if (!res.ok) {
      setError(res.error)
      return
    }

    navigate('/dashboard', { replace: true })
  }

  const handleResetSubmit = (e) => {
    e.preventDefault()
    if (!resetEmail.trim() || !resetEmail.includes('@')) return
    setResetSent(true)
  }

  const fillDemoAccount = (email) => {
    setIdentifier(email)
    setPassword('123456')
    setError('')
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-14">
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-6 sm:p-8 shadow-xs">
        {/* الشعار */}
        <div className="text-center space-y-2 mb-7">
          <img
            src={rafidLogo}
            alt="روافد"
            className="h-12 w-auto mx-auto object-contain mix-blend-multiply select-none"
          />

          {forgotMode ? (
            <>
              <h1 className="text-2xl font-extrabold text-[#173D32] pt-1">
                استعادة كلمة المرور
              </h1>
              <p className="text-xs sm:text-sm text-[#7C8980]">
                أدخل بريدك الإلكتروني المسجّل وسنرسل لك رابط إعادة التعيين.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-extrabold text-[#173D32] pt-1">
                تسجيل الدخول
              </h1>
              <p className="text-xs sm:text-sm text-[#7C8980]">
                أدخل بيانات حسابك لمتابعة طلبك في منظومة روافد.
              </p>
            </>
          )}
        </div>

        {/* وضع استعادة كلمة المرور */}
        {forgotMode ? (
          <div className="space-y-4">
            {resetSent ? (
              <div className="p-4 rounded-2xl bg-[#E7EEE4] text-[#173D32] text-sm text-center space-y-2">
                <CheckCircle2 className="w-7 h-7 mx-auto" />
                <p className="font-bold">تم إرسال رابط الاستعادة</p>
                <p className="text-xs text-[#1D2923]/80">
                  تحقق من بريدك الإلكتروني ({resetEmail}) لإعادة تعيين كلمة المرور.
                </p>
              </div>
            ) : (
              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    dir="ltr"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-sm text-[#1D2923] text-right focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  إرسال رابط الاستعادة
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                setForgotMode(false)
                setResetSent(false)
                setResetEmail('')
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 pt-2 text-xs sm:text-sm font-bold text-[#173D32] hover:underline cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة لتسجيل الدخول</span>
            </button>
          </div>
        ) : (
          /* نموذج تسجيل الدخول الرئيسي */
          <>
            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {/* البريد الإلكتروني أو الهاتف */}
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  البريد الإلكتروني أو رقم الهاتف
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value)
                    if (error) setError('')
                  }}
                  placeholder="name@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-sm text-[#1D2923] text-right placeholder:text-[#7C8980]/80 focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors"
                />
              </div>

              {/* كلمة المرور */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs sm:text-sm font-bold text-[#1D2923]">
                    كلمة المرور
                  </label>
                  <button
                    type="button"
                    onClick={() => setForgotMode(true)}
                    className="text-xs font-semibold text-[#7C8980] hover:text-[#173D32] cursor-pointer"
                  >
                    نسيت كلمة المرور؟
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (error) setError('')
                    }}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 pl-11 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-sm text-[#1D2923] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8980] hover:text-[#173D32] p-1 cursor-pointer"
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-2 py-3.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
              >
                تسجيل الدخول
              </button>
            </form>

            {/* رابط إنشاء حساب جديد */}
            <p className="mt-6 text-center text-xs sm:text-sm text-[#7C8980]">
              ليس لديك حساب؟{' '}
              <Link to="/signup" className="font-bold text-[#173D32] hover:underline">
                أنشئ حساباً جديداً
              </Link>
            </p>
          </>
        )}
      </div>

      {/* مساعدة خفيفة ومؤقتة للتجربة السريعة */}
      {!forgotMode && (
        <div className="mt-4 px-4 py-3 rounded-2xl bg-[#E7EEE4]/70 border border-[#E5EAE2] text-center text-xs text-[#7C8980] space-y-1.5">
          <div className="font-semibold text-[#173D32]">للتجربة السريعة بحساب جاهز:</div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fillDemoAccount('osama.tr@example.com')}
              className="px-3 py-1 rounded-full bg-white border border-[#E5EAE2] text-[#173D32] hover:border-[#173D32] font-semibold transition-colors cursor-pointer"
            >
              حساب طلب مكتمل
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('raouf.issa@example.com')}
              className="px-3 py-1 rounded-full bg-white border border-[#E5EAE2] text-[#173D32] hover:border-[#173D32] font-semibold transition-colors cursor-pointer"
            >
              حساب يحتاج استكمال بيانات
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
