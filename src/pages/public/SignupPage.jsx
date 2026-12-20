import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import rafidLogo from '../../assets/rafid-logo.png'

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

export default function SignupPage() {
  const { registerGraduate } = useApp()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (serverError) setServerError('')
  }

  // مؤشرات تحقق فورية لكلمة المرور
  const hasMinLen = form.password.length >= 6
  const hasLetter = /[A-Za-z\u0600-\u06FF]/.test(form.password)
  const hasNumber = /\d/.test(form.password)

  const validate = () => {
    const nextErrors = {}

    const nameParts = form.fullName.trim().split(/\s+/).filter(Boolean)
    if (nameParts.length < 3 || nameParts.some((p) => p.length < 2)) {
      nextErrors.fullName = 'أدخل الاسم الثلاثي كاملاً'
    }

    const cleanPhone = form.phone.replace(/[\s-]/g, '')
    if (!/^\d{9,15}$/.test(cleanPhone)) {
      nextErrors.phone = 'رقم الهاتف غير صحيح'
    }

    if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'البريد الإلكتروني غير صحيح'
    }

    if (!hasMinLen || !hasLetter || !hasNumber) {
      nextErrors.password = '6 خانات على الأقل (حروف وأرقام)'
    }

    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'كلمتا المرور غير متطابقتين'
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const res = await registerGraduate({
        fullName: form.fullName.trim().replace(/\s+/g, ' '),
        phone: form.phone.trim(),
        email: form.email.trim(),
        password: form.password,
      })

      if (!res.ok) {
        setServerError(res.error)
        return
      }

      sessionStorage.setItem('rafid_apply_session', '1')
      navigate('/apply', { replace: true })
    } finally {
      setLoading(false)
    }
  }

  const inputClass = (hasError) =>
    `w-full px-4 py-3 rounded-xl bg-[#F7F8F3] border text-sm text-[#1D2923] placeholder:text-[#7C8980]/80 focus:bg-white focus:outline-none transition-colors ${hasError
      ? 'border-rose-400 focus:border-rose-500'
      : 'border-[#E5EAE2] focus:border-[#173D32]'
    }`

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-14">
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-6 sm:p-8 shadow-xs">
        {/* الشعار والعنوان */}
        <div className="text-center space-y-2 mb-7">
          <img
            src={rafidLogo}
            alt="روافد"
            className="h-12 w-auto mx-auto object-contain mix-blend-multiply select-none"
          />
          <h1 className="text-2xl font-extrabold text-[#173D32] pt-1">
            إنشاء حساب جديد
          </h1>
          <p className="text-xs sm:text-sm text-[#7C8980]">
            أنشئ حسابك مرة واحدة، وستتعبأ بياناتك الأساسية تلقائياً في نموذج الطلب.
          </p>
        </div>

        {serverError && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* الاسم الثلاثي */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              الاسم الثلاثي
            </label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              placeholder="مثال: محمد سالم القمودي"
              className={inputClass(errors.fullName)}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
            )}
          </div>

          {/* رقم الهاتف */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              رقم الهاتف
            </label>
            <input
              type="tel"
              dir="ltr"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="091-0000000"
              className={`${inputClass(errors.phone)} text-right`}
            />
            {errors.phone && (
              <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
            )}
          </div>

          {/* البريد الإلكتروني (اختياري) */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              البريد الإلكتروني <span className="text-[#7C8980] font-normal">(اختياري)</span>
            </label>
            <input
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="name@example.com (اختياري)"
              className={`${inputClass(errors.email)} text-right`}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
            )}
          </div>

          {/* كلمة المرور */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="6 خانات على الأقل (حروف وأرقام)"
                className={`${inputClass(errors.password)} pl-11`}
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

            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
            )}
          </div>

          {/* تأكيد كلمة المرور */}
          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              تأكيد كلمة المرور
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => handleChange('confirmPassword', e.target.value)}
                placeholder="أعد كتابة كلمة المرور"
                className={`${inputClass(errors.confirmPassword)} pl-11`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#7C8980] hover:text-[#173D32] p-1 cursor-pointer"
                aria-label={showConfirm ? 'إخفاء تأكيد كلمة المرور' : 'إظهار تأكيد كلمة المرور'}
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword}</p>
            )}
          </div>

          {/* زر الإنشاء */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] disabled:opacity-60 text-[#173D32] font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
          >
            {loading ? 'جاري إنشاء الحساب...' : 'إنشاء الحساب والمتابعة'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs sm:text-sm text-[#7C8980]">
          لديك حساب بالفعل؟{' '}
          <Link to="/login" className="font-bold text-[#173D32] hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </div>
    </div>
  )
}
