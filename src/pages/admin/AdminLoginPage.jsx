import React, { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, AlertCircle, ArrowRight } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import rafidLogo from '../../assets/rafid-logo.png'

export default function AdminLoginPage() {
  const { isAdminLoggedIn, loginAdmin } = useApp()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (isAdminLoggedIn) {
    return <Navigate to="/admin" replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('أدخل البريد الإلكتروني وكلمة المرور')
      return
    }

    setLoading(true)
    try {
      const res = await loginAdmin({ email, password })
      if (!res.ok) {
        setError(res.error)
        return
      }
      navigate('/admin', { replace: true })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="min-h-screen bg-[#F7F8F3] text-[#1D2923] flex flex-col items-center justify-center px-4 py-10"
      dir="rtl"
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5EAE2] p-7 sm:p-8 shadow-xs">
        {/* اللوقو وعنوان بسيط بدون زحمة كلام */}
        <div className="text-center space-y-3 mb-7">
          <img
            src={rafidLogo}
            alt="رافد"
            className="h-12 w-auto mx-auto object-contain mix-blend-multiply select-none"
          />
          <h1 className="text-2xl font-extrabold text-[#173D32]">سجّل دخولك</h1>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              البريد الإلكتروني
            </label>
            <input
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError('')
              }}
              placeholder="admin@almaya.gov.ly"
              className="w-full px-4 py-3 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-sm text-[#1D2923] text-right placeholder:text-[#7C8980]/80 focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
              كلمة المرور
            </label>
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
            disabled={loading}
            className="w-full mt-2 py-3.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] disabled:opacity-60 text-[#173D32] font-extrabold text-sm sm:text-base transition-colors cursor-pointer"
          >
            {loading ? 'جاري الدخول...' : 'دخول'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5EAE2] text-center">
          {typeof window !== 'undefined' &&
          window.location.hostname.includes('rafid-almaya-admin') ? (
            <a
              href="https://rafid-almaya-2026.web.app"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7C8980] hover:text-[#173D32] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>فتح بوابة الخريجين</span>
            </a>
          ) : (
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7C8980] hover:text-[#173D32] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة لبوابة الخريجين</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
