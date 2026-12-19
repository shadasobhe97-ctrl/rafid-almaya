import React, { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Info,
  MapPin,
  GraduationCap,
  FileCheck,
  UserPlus,
  FileText,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react'
import { FAQS, MUNICIPALITY_AREAS } from '../../data/mockData'
import { useApp } from '../../context/AppContext'
import graduatesHeroImg from '../../assets/graduates-hero.png'
import rafidLogo from '../../assets/rafid-logo.png'

export default function HomePage() {
  const [openFaq, setOpenFaq] = useState(0)
  const { currentUser, currentUserApplication } = useApp()
  const location = useLocation()

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '')
      const el = document.getElementById(id)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }, [location.hash])

  const primaryAction = currentUser
    ? currentUserApplication
      ? { to: '/dashboard', label: 'متابعة حالة طلبي' }
      : { to: '/apply', label: 'استكمال تسجيل بياناتي' }
    : { to: '/signup', label: 'سجّل الآن' }

  const steps = [
    {
      number: '01',
      title: 'إنشاء حساب شخصي',
      desc: 'سجّل باسمك ورقم هاتفك وبريدك الإلكتروني مرة واحدة، وتتعبأ بياناتك تلقائياً في النموذج.',
      icon: UserPlus,
    },
    {
      number: '02',
      title: 'تعبئة البيانات والمرفقات',
      desc: 'أدخل محل إقامتك ومؤهلك العلمي وارفق السيرة الذاتية وشهادة التخرج.',
      icon: FileText,
    },
    {
      number: '03',
      title: 'المراجعة والمتابعة',
      desc: 'تحصل على رقم طلب فوري وتتابع حالة المراجعة وملاحظات البلدية من حسابك.',
      icon: CheckCircle2,
    },
  ]

  const conditions = [
    {
      title: 'الإقامة داخل بلدية الماية',
      desc: 'أن يكون الخريج مقيماً داخل النطاق الجغرافي لبلدية الماية ومحلاتها.',
      icon: MapPin,
    },
    {
      title: 'أي جامعة أو معهد معتمد',
      desc: 'التسجيل متاح لجميع التخصصات والمؤهلات العليا بغض النظر عن الجامعة.',
      icon: GraduationCap,
    },
    {
      title: 'طلب واحد لكل خريج',
      desc: 'يُقبل طلب واحد فقط لكل خريج مع إمكانية تحديث بياناته عند الحاجة.',
      icon: FileCheck,
    },
  ]

  return (
    <div>
      {/* 1. القسم الترحيبي (Hero) - هادئ ونظيف بدون تكرار */}
      <section id="home" className="bg-[#E7EEE4] -mt-[76px] pt-28 sm:pt-32 border-b border-[#E5EAE2] overflow-hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* شعار روافد نفسه بدل النص */}
          <h1 className="flex flex-col items-center">
            <img
              src={rafidLogo}
              alt="روافد"
              className="h-24 sm:h-28 lg:h-32 w-auto object-contain mix-blend-multiply select-none"
            />
            <span className="sr-only">روافد</span>
            <span className="block mt-1 text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#173D32]">
              لخريجي بلدية الماية
            </span>
          </h1>

          {/* سطر تعريفي واحد مباشر بدون تكرار */}
          <p className="mt-4 text-sm sm:text-base lg:text-lg text-[#7C8980] max-w-xl mx-auto leading-relaxed">
            قاعدة بيانات رقمية لحصر وتوثيق مؤهلات الخريجين المقيمين داخل نطاق البلدية.
          </p>

          {/* زرّين بيضاويين بسيطين */}
          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to={primaryAction.to}
              className="w-full sm:w-auto px-8 py-3 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] font-extrabold text-sm sm:text-base shadow-xs transition-colors"
            >
              {primaryAction.label}
            </Link>

            {!currentUser && (
              <Link
                to="/login"
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-transparent hover:bg-[#173D32]/5 text-[#173D32] font-bold text-sm sm:text-base border border-[#173D32]/35 transition-colors"
              >
                لدي حساب بالفعل
              </Link>
            )}
          </div>

          {/* صورة الخريجين في المنتصف مع بطاقتين جانبيتين خفيفتين */}
          <div className="relative mt-10 sm:mt-12 max-w-4xl mx-auto flex items-end justify-center">
            <div className="hidden md:flex items-center gap-3 bg-white border border-[#E5EAE2] rounded-2xl px-4 py-3 shadow-sm absolute right-0 top-1/3 z-10 text-right">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFD60A] shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-[#173D32]">7 محلات</div>
                <div className="text-xs text-[#7C8980]">نطاق بلدية الماية</div>
              </div>
            </div>

            <img
              src={graduatesHeroImg}
              alt="خريجو بلدية الماية"
              className="w-full max-w-md sm:max-w-xl lg:max-w-2xl mx-auto block object-contain select-none"
            />

            <div className="hidden md:flex items-center gap-3 bg-white border border-[#E5EAE2] rounded-2xl px-4 py-3 shadow-sm absolute left-0 bottom-10 z-10 text-right">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FFD60A] shrink-0" />
              <div>
                <div className="text-sm font-extrabold text-[#173D32]">تنظيم رقمي</div>
                <div className="text-xs text-[#7C8980]">لكافة التخصصات</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* شريط التنويه المختصر والواضح */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
        <div className="bg-white border border-[#E5EAE2] rounded-2xl p-4 sm:p-5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#E7EEE4] text-[#173D32] flex items-center justify-center shrink-0">
            <Info className="w-4 h-4" />
          </div>
          <p className="text-xs sm:text-sm text-[#1D2923] leading-relaxed">
            <strong className="text-[#173D32]">تنويه:</strong> روافد منظومة لحصر وتنظيم بيانات
            الخريجين ومراجعتها من قبل البلدية فقط،{' '}
            <strong className="text-[#173D32]">وليست منصة توظيف مباشر</strong> ولا تعني التعيين
            الوظيفي.
          </p>
        </div>
      </section>

      {/* 2. الفئات المستهدفة وشروط التسجيل */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#173D32]">
            شروط التسجيل والفئات المستهدفة
          </h2>
          <p className="text-sm sm:text-base text-[#7C8980]">
            ضوابط بسيطة لضمان دقة السجل الرسمي للخريجين
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {conditions.map((item, idx) => {
            const Icon = item.icon
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-[#E5EAE2] space-y-3"
              >
                <div className="w-11 h-11 rounded-xl bg-[#E7EEE4] text-[#173D32] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-[#173D32]">{item.title}</h3>
                <p className="text-sm text-[#7C8980] leading-relaxed">{item.desc}</p>
              </div>
            )
          })}
        </div>

        {/* المحلات المشمولة */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E5EAE2] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#173D32] shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#FFD60A]" />
            <span>المناطق المشمولة:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {MUNICIPALITY_AREAS.map((area) => (
              <span
                key={area}
                className="px-3.5 py-1.5 rounded-full bg-[#F7F8F3] border border-[#E5EAE2] text-[#1D2923] text-xs sm:text-sm font-medium"
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3. خطوات التسجيل */}
      <section id="steps" className="scroll-mt-24 bg-[#E7EEE4]/55 border-y border-[#E5EAE2] py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#173D32]">
              كيف تسجّل في روافد؟
            </h2>
            <p className="text-sm sm:text-base text-[#7C8980]">
              ثلاث خطوات سريعة من الهاتف أو الكمبيوتر
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {steps.map((step) => {
              const Icon = step.icon
              return (
                <div
                  key={step.number}
                  className="rounded-2xl p-6 bg-white border border-[#E5EAE2] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-[#173D32] text-white text-xs font-bold">
                      {step.number}
                    </span>
                    <Icon className="w-5 h-5 text-[#173D32]" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#173D32] pt-1">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#7C8980] leading-relaxed">{step.desc}</p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 4. الأسئلة الشائعة */}
      <section id="faq" className="scroll-mt-24 max-w-3xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-6">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#173D32]">
            الأسئلة الشائعة
          </h2>
          <p className="text-sm sm:text-base text-[#7C8980]">
            إجابات سريعة حول التسجيل في منظومة روافد
          </p>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-[#E5EAE2] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full text-right px-5 py-4 flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#173D32] hover:bg-[#F7F8F3] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    {isOpen && <span className="w-2 h-2 rounded-full bg-[#FFD60A] shrink-0" />}
                    <span>{item.q}</span>
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[#7C8980] transition-transform ${isOpen ? 'rotate-180 text-[#173D32]' : ''
                      }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-2 text-sm text-[#7C8980] leading-relaxed border-t border-[#E5EAE2]">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
