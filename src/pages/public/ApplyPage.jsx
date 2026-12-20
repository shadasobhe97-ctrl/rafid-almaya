import React, { useState, useEffect, useRef } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  User,
  GraduationCap,
  Upload,
  Check,
  ArrowRight,
  ArrowLeft,
  FileText,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Lock,
  Copy,
  Loader2,
  ExternalLink,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { DEGREE_LEVELS } from '../../data/mockData'
import { uploadDocumentFile, getFileMeta } from '../../services/cloudinary'
import ConfirmModal from '../../components/ui/ConfirmModal'

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/
const GRADUATION_YEARS = Array.from({ length: 22 }, (_, i) => 2026 - i)

function createDefaultForm(user, defaultArea, defaultUni) {
  return {
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    area: defaultArea || '',
    address: '',
    university: defaultUni || '',
    otherUniversity: '',
    faculty: '',
    department: '',
    degree: 'بكالوريوس',
    graduationYear: 2025,
    gpa: '',
    cv: null,
    certificate: null,
    additional: null,
  }
}

export default function ApplyPage() {
  const {
    currentUser,
    currentUserApplication,
    areas,
    universities,
    submitApplication,
    deleteApplication,
    loadApplicationDraft,
    saveApplicationDraft,
  } = useApp()
  const navigate = useNavigate()

  const defaultArea = areas[0] || ''
  const defaultUni = universities[0] || ''

  const initialDraft = currentUser ? loadApplicationDraft(currentUser.id) : null
  const isReturningFromClosedSession =
    Boolean(initialDraft?.step) && sessionStorage.getItem('rafid_apply_session') !== '1'

  const [step, setStep] = useState(() => initialDraft?.step || 1)
  const [form, setForm] = useState(() =>
    initialDraft?.form
      ? { ...createDefaultForm(currentUser, defaultArea, defaultUni), ...initialDraft.form }
      : createDefaultForm(currentUser, defaultArea, defaultUni)
  )
  const [restoredDraft, setRestoredDraft] = useState(() => Boolean(initialDraft?.form))
  const [errors, setErrors] = useState({})
  const [uploadingField, setUploadingField] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [submittedApp, setSubmittedApp] = useState(null)
  const [copiedId, setCopiedId] = useState(false)
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)
  const loadedUserIdRef = useRef(currentUser?.id || null)

  useEffect(() => {
    if (!currentUser) return
    if (loadedUserIdRef.current !== currentUser.id) {
      loadedUserIdRef.current = currentUser.id
      const saved = loadApplicationDraft(currentUser.id)
      if (saved?.form) {
        setForm({ ...createDefaultForm(currentUser, defaultArea, defaultUni), ...saved.form })
        setStep(saved.step || 1)
        setRestoredDraft(true)
      } else {
        setForm(createDefaultForm(currentUser, defaultArea, defaultUni))
        setStep(1)
        setRestoredDraft(false)
      }
    }
  }, [currentUser, defaultArea, defaultUni, loadApplicationDraft])

  useEffect(() => {
    if (!currentUser || currentUserApplication || submittedApp) return
    saveApplicationDraft(currentUser.id, { step, form })
  }, [currentUser, currentUserApplication, submittedApp, step, form, saveApplicationDraft])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  // رفع حقيقي للملف عبر Cloudinary
  const handleFileSelect = async (field, event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setUploadingField(field)
    setErrors((prev) => ({ ...prev, [field]: '' }))

    try {
      const uploaded = await uploadDocumentFile(file)
      handleChange(field, uploaded)
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [field]: err.message || 'تعذّر رفع الملف',
      }))
    } finally {
      setUploadingField(null)
    }
  }

  const validateStep = (targetStep) => {
    const nextErrors = {}

    if (targetStep === 1) {
      const parts = form.fullName.trim().split(/\s+/).filter(Boolean)
      if (parts.length < 3 || parts.some((p) => p.length < 2)) {
        nextErrors.fullName = 'أدخل الاسم الثلاثي كاملاً'
      }
      const cleanPhone = form.phone.replace(/[\s-]/g, '')
      if (!/^\d{9,15}$/.test(cleanPhone)) {
        nextErrors.phone = 'رقم الهاتف غير صحيح'
      }
      if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
        nextErrors.email = 'البريد الإلكتروني غير صحيح'
      }
      if (!form.address.trim() || form.address.trim().length < 4) {
        nextErrors.address = 'أدخل العنوان بوضوح'
      }
    }

    if (targetStep === 2) {
      if (form.university === 'أخرى' && !form.otherUniversity.trim()) {
        nextErrors.otherUniversity = 'أدخل اسم الجامعة'
      }
      if (!form.faculty.trim()) {
        nextErrors.faculty = 'أدخل اسم الكلية'
      }
      if (!form.department.trim()) {
        nextErrors.department = 'أدخل القسم أو التخصص'
      }
    }

    if (targetStep === 3) {
      if (!getFileMeta(form.cv).name) {
        nextErrors.cv = 'يرجى إرفاق السيرة الذاتية'
      }
      if (!getFileMeta(form.certificate).name) {
        nextErrors.certificate = 'يرجى إرفاق شهادة التخرج'
      }
    }

    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleNext = () => {
    if (!validateStep(step)) return
    setStep((prev) => Math.min(prev + 1, 3))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handlePrev = () => {
    setStep((prev) => Math.max(prev - 1, 1))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (uploadingField) return
    if (!validateStep(3)) return

    const finalUniversity =
      form.university === 'أخرى' ? form.otherUniversity.trim() : form.university

    setSubmitting(true)
    try {
      const res = await submitApplication({
        fullName: form.fullName.trim().replace(/\s+/g, ' '),
        phone: form.phone.trim(),
        email: form.email.trim(),
        area: form.area,
        address: form.address.trim(),
        university: finalUniversity,
        faculty: form.faculty.trim(),
        department: form.department.trim(),
        degree: form.degree,
        graduationYear: Number(form.graduationYear),
        gpa: form.gpa.trim(),
        files: {
          cv: getFileMeta(form.cv),
          certificate: getFileMeta(form.certificate),
          additional: getFileMeta(form.additional),
        },
      })

      if (!res.ok) {
        setSubmitError(res.error)
        return
      }

      setSubmittedApp(res.application)
    } finally {
      setSubmitting(false)
    }
  }

  const handleCopyId = () => {
    if (!submittedApp?.id) return
    navigator.clipboard?.writeText(submittedApp.id)
    setCopiedId(true)
    setTimeout(() => setCopiedId(false), 2000)
  }

  const handleConfirmDeleteSubmitted = async () => {
    if (submittedApp?.docId || submittedApp?.id) {
      await deleteApplication(submittedApp.docId || submittedApp.id)
    }
    setConfirmCancelOpen(false)
    setSubmittedApp(null)
    navigate('/dashboard', { replace: true })
  }

  if (!currentUser) {
    return (
      <div className="max-w-md mx-auto px-4 py-14 text-center">
        <div className="bg-white rounded-3xl border border-[#E5EAE2] p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E7EEE4] text-[#173D32] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-[#173D32]">سجّل الدخول أولاً للمتابعة</h1>
          <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
            <Link
              to="/signup"
              className="px-6 py-3 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-sm font-extrabold transition-colors"
            >
              إنشاء حساب جديد
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-full bg-[#E7EEE4] hover:bg-[#dce6d8] text-[#173D32] text-sm font-bold transition-colors"
            >
              تسجيل الدخول
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (currentUserApplication && !submittedApp) {
    return <Navigate to="/dashboard" replace />
  }

  if (isReturningFromClosedSession && !submittedApp) {
    return <Navigate to="/dashboard" replace />
  }

  const stepsMeta = [
    { id: 1, title: 'البيانات الشخصية', icon: User },
    { id: 2, title: 'البيانات العلمية', icon: GraduationCap },
    { id: 3, title: 'المرفقات', icon: Upload },
  ]

  const inputClass = (hasError) =>
    `w-full px-4 py-3 rounded-xl bg-[#F7F8F3] border text-sm text-[#1D2923] placeholder:text-[#7C8980]/80 focus:bg-white focus:outline-none transition-colors ${
      hasError
        ? 'border-rose-400 focus:border-rose-500'
        : 'border-[#E5EAE2] focus:border-[#173D32]'
    }`

  const progressWidth = step === 1 ? '33.3%' : step === 2 ? '66.6%' : '100%'

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:py-12 space-y-6">
      <div className="space-y-4">
        <div className="text-center space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#173D32]">
            تسجيل بيانات الخريج
          </h1>
          <p className="text-xs sm:text-sm text-[#7C8980]">المرحلة {step} من 3</p>
        </div>

        {/* شريط المراحل الثلاث */}
        <div className="bg-white rounded-2xl border border-[#E5EAE2] p-3 sm:p-4 space-y-3">
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {stepsMeta.map((item) => {
              const Icon = item.icon
              const isDone = step > item.id
              const isCurrent = step === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id < step) setStep(item.id)
                  }}
                  disabled={item.id > step}
                  className={`min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 py-2 px-1.5 sm:px-2 rounded-xl text-[11px] sm:text-xs font-bold transition-colors ${
                    isCurrent
                      ? 'bg-[#E7EEE4] text-[#173D32]'
                      : isDone
                      ? 'text-[#173D32] hover:bg-[#F7F8F3] cursor-pointer'
                      : 'text-[#7C8980] opacity-70 cursor-default'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                      isDone
                        ? 'bg-[#173D32] text-white'
                        : isCurrent
                        ? 'bg-[#FFD60A] text-[#173D32]'
                        : 'bg-[#F7F8F3] border border-[#E5EAE2] text-[#7C8980]'
                    }`}
                  >
                    {isDone ? <Check className="w-4 h-4" /> : <Icon className="w-3.5 h-3.5" />}
                  </span>
                  <span className="truncate max-w-full">{item.title}</span>
                </button>
              )
            })}
          </div>

          <div className="h-1.5 w-full rounded-full bg-[#E7EEE4] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#FFD60A] transition-all duration-300"
              style={{ width: progressWidth }}
            />
          </div>
        </div>
      </div>

      {restoredDraft && (
        <div className="px-4 py-2.5 rounded-2xl bg-[#E7EEE4]/80 border border-[#E5EAE2] text-xs font-semibold text-[#173D32] flex items-center justify-between gap-2">
          <span>تم استرجاع بياناتك المحفوظة لتكمل من حيث توقفت.</span>
          <button
            type="button"
            onClick={() => setRestoredDraft(false)}
            className="text-[#7C8980] hover:text-[#173D32] cursor-pointer"
          >
            إخفاء
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl border border-[#E5EAE2] p-6 sm:p-8 shadow-xs space-y-6"
        noValidate
      >
        {submitError && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        {/* المرحلة 1: البيانات الشخصية */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="pb-2 border-b border-[#E5EAE2] flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#173D32]">
                البيانات الشخصية
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#E7EEE4] text-[#173D32]">
                معبّأ تلقائياً وقابل للتعديل
              </span>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                الاسم الثلاثي
              </label>
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => handleChange('fullName', e.target.value)}
                className={inputClass(errors.fullName)}
              />
              {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  رقم الهاتف
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={form.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  className={`${inputClass(errors.phone)} text-right`}
                />
                {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  البريد الإلكتروني <span className="text-[#7C8980] font-normal">(اختياري)</span>
                </label>
                <input
                  type="email"
                  dir="ltr"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="اختياري"
                  className={`${inputClass(errors.email)} text-right`}
                />
                {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                المنطقة / محل الإقامة (بلدية الماية)
              </label>
              <select
                value={form.area}
                onChange={(e) => handleChange('area', e.target.value)}
                className={inputClass(false)}
              >
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                العنوان بالتفصيل
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => handleChange('address', e.target.value)}
                placeholder="مثال: قرب الميدان الرئيسي، شارع المسجد"
                className={inputClass(errors.address)}
              />
              {errors.address && <p className="mt-1 text-xs text-rose-600">{errors.address}</p>}
            </div>
          </div>
        )}

        {/* المرحلة 2: البيانات العلمية */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="pb-2 border-b border-[#E5EAE2]">
              <h2 className="text-base sm:text-lg font-extrabold text-[#173D32]">
                البيانات العلمية
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  المؤهل العلمي
                </label>
                <select
                  value={form.degree}
                  onChange={(e) => handleChange('degree', e.target.value)}
                  className={inputClass(false)}
                >
                  {DEGREE_LEVELS.map((deg) => (
                    <option key={deg} value={deg}>
                      {deg}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  سنة التخرج
                </label>
                <select
                  value={form.graduationYear}
                  onChange={(e) => handleChange('graduationYear', e.target.value)}
                  className={inputClass(false)}
                >
                  {GRADUATION_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                اسم الجامعة أو المعهد
              </label>
              <select
                value={form.university}
                onChange={(e) => handleChange('university', e.target.value)}
                className={inputClass(false)}
              >
                {universities.map((uni) => (
                  <option key={uni} value={uni}>
                    {uni}
                  </option>
                ))}
              </select>
            </div>

            {form.university === 'أخرى' && (
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  اكتب اسم الجامعة
                </label>
                <input
                  type="text"
                  value={form.otherUniversity}
                  onChange={(e) => handleChange('otherUniversity', e.target.value)}
                  placeholder="اسم الجامعة أو المؤسسة التعليمية"
                  className={inputClass(errors.otherUniversity)}
                />
                {errors.otherUniversity && (
                  <p className="mt-1 text-xs text-rose-600">{errors.otherUniversity}</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  الكلية
                </label>
                <input
                  type="text"
                  value={form.faculty}
                  onChange={(e) => handleChange('faculty', e.target.value)}
                  placeholder="مثال: كلية الهندسة"
                  className={inputClass(errors.faculty)}
                />
                {errors.faculty && <p className="mt-1 text-xs text-rose-600">{errors.faculty}</p>}
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                  القسم أو التخصص
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => handleChange('department', e.target.value)}
                  placeholder="مثال: هندسة برمجيات"
                  className={inputClass(errors.department)}
                />
                {errors.department && (
                  <p className="mt-1 text-xs text-rose-600">{errors.department}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-bold text-[#1D2923] mb-1.5">
                التقدير أو المعدل{' '}
                <span className="text-[#7C8980] font-normal">(اختياري)</span>
              </label>
              <input
                type="text"
                value={form.gpa}
                onChange={(e) => handleChange('gpa', e.target.value)}
                placeholder="مثال: جيد جداً (83%)"
                className={inputClass(false)}
              />
            </div>
          </div>
        )}

        {/* المرحلة 3: المرفقات الحقيقية عبر Cloudinary */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="pb-2 border-b border-[#E5EAE2]">
              <h2 className="text-base sm:text-lg font-extrabold text-[#173D32]">
                المرفقات والوثائق
              </h2>
              <p className="text-xs text-[#7C8980] mt-0.5">
                الصيغ المسموحة: PDF أو صور (بحد أقصى 5 ميجابايت لكل ملف).
              </p>
            </div>

            <FileUploadBox
              title="السيرة الذاتية (CV)"
              required
              fileEntry={form.cv}
              uploading={uploadingField === 'cv'}
              error={errors.cv}
              onSelect={(e) => handleFileSelect('cv', e)}
              onRemove={() => handleChange('cv', null)}
            />

            <FileUploadBox
              title="شهادة أو إفادة التخرج"
              required
              fileEntry={form.certificate}
              uploading={uploadingField === 'certificate'}
              error={errors.certificate}
              onSelect={(e) => handleFileSelect('certificate', e)}
              onRemove={() => handleChange('certificate', null)}
            />

            <FileUploadBox
              title="مستندات إضافية"
              required={false}
              fileEntry={form.additional}
              uploading={uploadingField === 'additional'}
              error={errors.additional}
              onSelect={(e) => handleFileSelect('additional', e)}
              onRemove={() => handleChange('additional', null)}
            />

            <div className="rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] p-4 space-y-2 text-xs">
              <div className="font-bold text-[#173D32]">ملخص سريع قبل الإرسال:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[#7C8980]">
                <div>
                  الاسم: <strong className="text-[#1D2923]">{form.fullName}</strong>
                </div>
                <div>
                  الإقامة: <strong className="text-[#1D2923]">{form.area}</strong>
                </div>
                <div>
                  المؤهل:{' '}
                  <strong className="text-[#1D2923]">
                    {form.degree} — {form.department}
                  </strong>
                </div>
                <div>
                  الجامعة:{' '}
                  <strong className="text-[#1D2923]">
                    {form.university === 'أخرى' ? form.otherUniversity : form.university} (
                    {form.graduationYear})
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* أزرار التنقل بين المراحل */}
        <div className="pt-4 border-t border-[#E5EAE2] flex items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handlePrev}
              className="inline-flex items-center gap-1.5 px-5 py-3 rounded-full bg-[#F7F8F3] hover:bg-[#E7EEE4] text-[#173D32] text-sm font-bold border border-[#E5EAE2] transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>السابق</span>
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-7 py-3 rounded-full bg-[#173D32] hover:bg-[#112F26] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <span>التالي</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting || Boolean(uploadingField)}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] disabled:opacity-60 text-[#173D32] text-sm font-extrabold transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Check className="w-4 h-4" />
              )}
              <span>{submitting ? 'جاري الإرسال...' : 'إرسال الطلب'}</span>
            </button>
          )}
        </div>
      </form>

      {/* دايلوق تأكيد إرسال الطلب بنجاح */}
      {submittedApp && (
        <div
          className="fixed inset-0 z-50 bg-[#173D32]/40 backdrop-blur-xs flex items-center justify-center p-4"
          dir="rtl"
        >
          <div className="bg-white rounded-3xl border border-[#E5EAE2] max-w-md w-full p-7 sm:p-8 text-center space-y-5 shadow-xl">
            <div className="w-16 h-16 rounded-full bg-[#E7EEE4] text-[#173D32] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#173D32]">
                تم إرسال طلبك بنجاح
              </h2>
              <p className="text-xs sm:text-sm text-[#7C8980] leading-relaxed">
                تم استلام طلبك بنجاح، وسيتم مراجعته والرد عليك من قبل إدارة بلدية الماية.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] p-4 space-y-1.5">
              <div className="text-xs font-semibold text-[#7C8980]">رقم الطلب</div>
              <div className="flex items-center justify-center gap-2">
                <span className="text-xl sm:text-2xl font-mono font-black text-[#173D32] tracking-wider">
                  {submittedApp.id}
                </span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="p-2 rounded-xl bg-white border border-[#E5EAE2] hover:border-[#173D32] text-[#173D32] transition-colors cursor-pointer"
                  title="نسخ رقم الطلب"
                >
                  {copiedId ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              {copiedId && <div className="text-xs font-bold text-[#173D32]">تم النسخ</div>}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/dashboard', { replace: true })}
                className="flex-1 py-3 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-sm font-extrabold transition-colors cursor-pointer"
              >
                تم
              </button>
              <button
                type="button"
                onClick={() => setConfirmCancelOpen(true)}
                className="flex-1 py-3 rounded-full bg-[#F7F8F3] hover:bg-rose-50 text-[#7C8980] hover:text-rose-700 border border-[#E5EAE2] hover:border-rose-200 text-sm font-bold transition-colors cursor-pointer"
              >
                إلغاء الطلب
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmCancelOpen}
        title="تأكيد إلغاء الطلب"
        message="سيتم حذف طلبك نهائياً من المنظومة ومن لوحة إدارة البلدية. هل أنت متأكد؟"
        confirmLabel="نعم، إلغاء الطلب"
        cancelLabel="تراجع"
        danger
        onConfirm={handleConfirmDeleteSubmitted}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  )
}

function FileUploadBox({ title, required, fileEntry, uploading, error, onSelect, onRemove }) {
  const { name, url } = getFileMeta(fileEntry)

  return (
    <div
      className={`rounded-2xl p-4 border transition-colors ${
        error
          ? 'bg-rose-50/40 border-rose-300'
          : name
          ? 'bg-[#E7EEE4]/40 border-[#173D32]/30'
          : 'bg-[#F7F8F3] border-[#E5EAE2]'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs sm:text-sm font-bold text-[#1D2923]">
          {title}{' '}
          {required ? (
            <span className="text-rose-500">*</span>
          ) : (
            <span className="text-[#7C8980] font-normal">(اختياري)</span>
          )}
        </span>
        {name && (
          <span className="text-[11px] font-bold text-[#173D32] bg-[#E7EEE4] px-2.5 py-0.5 rounded-full">
            تم الرفع
          </span>
        )}
      </div>

      {uploading ? (
        <div className="flex items-center gap-2 text-xs font-bold text-[#173D32] py-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>جاري رفع الملف...</span>
        </div>
      ) : name ? (
        <div className="flex items-center justify-between gap-3 bg-white border border-[#E5EAE2] rounded-xl px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2 truncate text-[#1D2923] font-medium">
            <FileText className="w-4 h-4 text-[#173D32] shrink-0" />
            <span className="truncate">{name}</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {url && (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#173D32] hover:bg-[#E7EEE4] p-1.5 rounded-lg transition-colors"
                title="معاينة الملف"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <button
              type="button"
              onClick={onRemove}
              className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition-colors cursor-pointer"
              title="إزالة الملف"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#173D32] hover:bg-[#112F26] text-white text-xs font-bold cursor-pointer transition-colors">
          <Upload className="w-3.5 h-3.5" />
          <span>اختيار ورفع ملف</span>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
            onChange={onSelect}
            className="hidden"
          />
        </label>
      )}

      {error && <p className="mt-1.5 text-xs text-rose-600">{error}</p>}
    </div>
  )
}
