import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  User,
  GraduationCap,
  FileText,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Upload,
  Trash2,
  X,
  Check,
  MessageSquare,
  Clock,
  Send,
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  ExternalLink,
  Loader2,
  BellRing,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { DEGREE_LEVELS } from '../../data/mockData'
import { uploadDocumentFile, getFileMeta } from '../../services/cloudinary'
import StatusBadge from '../../components/ui/StatusBadge'
import ConfirmModal from '../../components/ui/ConfirmModal'

const GRADUATION_YEARS = Array.from({ length: 22 }, (_, i) => 2026 - i)

export default function GraduateDashboardPage() {
  const {
    currentUser,
    currentUserApplication,
    areas,
    universities,
    updateApplication,
    deleteApplication,
    loadApplicationDraft,
    clearApplicationDraft,
    logoutGraduate,
    notificationPermission,
    pushConnected,
    enableNotifications,
  } = useApp()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('personal') // 'personal' | 'academic' | 'files'
  const [isEditing, setIsEditing] = useState(false)
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false)
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false)
  const [uploadingField, setUploadingField] = useState(null)
  const [savedNotice, setSavedNotice] = useState('')
  const [editError, setEditError] = useState('')
  const [draftState, setDraftState] = useState(() =>
    currentUser ? loadApplicationDraft(currentUser.id) : null
  )

  const app = currentUserApplication

  const [editForm, setEditForm] = useState({
    phone: '',
    area: areas[0] || '',
    address: '',
    university: universities[0] || '',
    otherUniversity: '',
    faculty: '',
    department: '',
    degree: 'بكالوريوس',
    graduationYear: 2025,
    gpa: '',
    cv: '',
    certificate: '',
    additional: '',
  })

  useEffect(() => {
    if (currentUser && !app) {
      setDraftState(loadApplicationDraft(currentUser.id))
    }
  }, [currentUser, app, loadApplicationDraft])

  useEffect(() => {
    if (app) {
      const isKnownUni = universities.includes(app.university)
      setEditForm({
        phone: app.phone || '',
        area: app.area || areas[0] || '',
        address: app.address || '',
        university: isKnownUni ? app.university : 'أخرى',
        otherUniversity: isKnownUni ? '' : app.university || '',
        faculty: app.faculty || '',
        department: app.department || '',
        degree: app.degree || 'بكالوريوس',
        graduationYear: app.graduationYear || 2025,
        gpa: app.gpa || '',
        cv: app.files?.cv || null,
        certificate: app.files?.certificate || null,
        additional: app.files?.additional || null,
      })
    }
  }, [app, areas, universities])

  // الحالة 1: حساب مسجّل دخول ولم يكمل إرسال طلبه بعد (رسالة واضحة: إكمال التسجيل أو إلغاء والعودة للترحيب)
  if (!app) {
    const hasDraft = Boolean(draftState?.step)
    const draftStep = draftState?.step || 1

    const handleCancelAndReturnHome = async () => {
      clearApplicationDraft(currentUser.id)
      await logoutGraduate()
      navigate('/', { replace: true })
    }

    return (
      <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white rounded-3xl border border-[#E5EAE2] p-7 sm:p-8 text-center space-y-5 shadow-xs">
          {hasDraft && (
            <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-[#FFD60A]/25 text-[#173D32] text-xs font-extrabold">
              توقفت عند المرحلة {draftStep} من 3
            </div>
          )}

          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#173D32]">
              {hasDraft ? 'هل ترغب في إكمال التسجيل؟' : 'لم تكمل تقديم طلبك بعد'}
            </h1>
            <p className="text-sm text-[#7C8980] leading-relaxed">
              {hasDraft
                ? `مرحباً ${(currentUser.fullName || '').split(' ')[0] || 'بك'}، بياناتك محفوظة ويمكنك المتابعة مباشرة من المرحلة ${draftStep} أو الإلغاء والعودة للشاشة الرئيسية.`
                : `مرحباً ${(currentUser.fullName || '').split(' ')[0] || 'بك'}، حسابك جاهز ويمكنك بدء تعبئة بياناتك الآن أو العودة للشاشة الرئيسية.`}
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <Link
              to="/apply"
              onClick={() => sessionStorage.setItem('rafid_apply_session', '1')}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-sm font-extrabold transition-colors"
            >
              <span>{hasDraft ? 'إكمال التسجيل' : 'بدء تسجيل البيانات'}</span>
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={handleCancelAndReturnHome}
              className="w-full py-3 rounded-full bg-[#F7F8F3] hover:bg-rose-50 text-[#7C8980] hover:text-rose-700 border border-[#E5EAE2] hover:border-rose-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              لا، إلغاء والعودة للرئيسية
            </button>
          </div>
        </div>
      </div>
    )
  }

  // الحالة 2: خريج قدّم طلبه بالفعل — ملف شخصي مرتب بدون دائرة الصورة
  const canEdit = app.status === 'NEW' || app.status === 'NEEDS_COMPLETION'
  const canCancel = app.status === 'NEW'

  // التحقق قبل فتح رسالة تأكيد التعديل
  const handleRequestSaveEdit = (e) => {
    e.preventDefault()
    setEditError('')

    if (
      !editForm.phone.trim() ||
      !editForm.faculty.trim() ||
      !editForm.department.trim()
    ) {
      setEditError('يرجى تعبئة الحقول المطلوبة')
      return
    }
    if (editForm.university === 'أخرى' && !editForm.otherUniversity.trim()) {
      setEditError('أدخل اسم الجامعة')
      return
    }
    if (!getFileMeta(editForm.certificate).name) {
      setEditError('يرجى إرفاق شهادة التخرج')
      return
    }

    setConfirmSaveOpen(true)
  }

  // تنفيذ حفظ التعديلات بعد التأكيد
  const handleConfirmSaveEdit = async () => {
    setConfirmSaveOpen(false)

    const finalUniversity =
      editForm.university === 'أخرى' ? editForm.otherUniversity.trim() : editForm.university
    const nextStatus = app.status === 'NEEDS_COMPLETION' ? 'UNDER_REVIEW' : app.status

    await updateApplication(app.docId || app.id, {
      phone: editForm.phone.trim(),
      area: editForm.area,
      address: editForm.address.trim(),
      university: finalUniversity,
      faculty: editForm.faculty.trim(),
      department: editForm.department.trim(),
      degree: editForm.degree,
      graduationYear: Number(editForm.graduationYear),
      gpa: editForm.gpa.trim(),
      files: {
        cv: getFileMeta(editForm.cv),
        certificate: getFileMeta(editForm.certificate),
        additional: getFileMeta(editForm.additional),
      },
      status: nextStatus,
    })

    setIsEditing(false)
    setSavedNotice(
      app.status === 'NEEDS_COMPLETION'
        ? 'تم تحديث بياناتك وإرسالها للإدارة للمراجعة.'
        : 'تم حفظ التعديلات بنجاح.'
    )
    setTimeout(() => setSavedNotice(''), 4000)
  }

  const handleConfirmCancelApp = async () => {
    setConfirmCancelOpen(false)
    await deleteApplication(app.docId || app.id)
  }

  const handleFileChange = async (field, e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingField(field)
    setEditError('')
    try {
      const uploaded = await uploadDocumentFile(file)
      setEditForm((prev) => ({ ...prev, [field]: uploaded }))
    } catch (err) {
      setEditError(err.message || 'تعذّر رفع الملف')
    } finally {
      setUploadingField(null)
    }
  }

  const step2State =
    app.status === 'COMPLETED'
      ? 'done'
      : app.status === 'NEEDS_COMPLETION'
      ? 'warning'
      : app.status === 'UNDER_REVIEW'
      ? 'current'
      : 'pending'

  const trackerSteps = [
    {
      title: 'استلام الطلب',
      subtitle: app.submissionDate,
      state: app.status === 'NEW' ? 'current' : 'done',
      icon: Send,
    },
    {
      title: app.status === 'NEEDS_COMPLETION' ? 'تعديل / استكمال' : 'المراجعة',
      subtitle:
        app.status === 'NEEDS_COMPLETION'
          ? 'بانتظار تعديلك'
          : app.status === 'UNDER_REVIEW'
          ? 'جاري الفحص'
          : app.status === 'COMPLETED'
          ? 'تمت المراجعة'
          : 'قريباً',
      state: step2State,
      icon: app.status === 'NEEDS_COMPLETION' ? AlertCircle : Clock,
    },
    {
      title: 'مكتمل المراجعة',
      subtitle: app.status === 'COMPLETED' ? 'معتمد في السجل' : 'المرحلة النهائية',
      state: app.status === 'COMPLETED' ? 'done' : 'pending',
      icon: CheckCircle2,
    },
  ]

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-sm text-[#1D2923] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors'

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-5">
      {/* رسالة نجاح بعد الحفظ */}
      {savedNotice && (
        <div className="p-3.5 rounded-2xl bg-[#173D32] text-white text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FFD60A] shrink-0" />
            <span>{savedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setSavedNotice('')}
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* شريط خفيف لتفعيل الإشعارات بالصوت والربط بالخلفية (يختفي تلقائياً بمجرد الاتصال) */}
      {(notificationPermission === 'default' ||
        (notificationPermission === 'granted' && !pushConnected)) && (
        <div className="p-4 rounded-3xl bg-[#E7EEE4] border border-[#D8E5D4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-white text-[#173D32] flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#173D32]">
              فعّل الإشعارات ليصلك رد بلدية الماية فوراً بصوت تنبيه حتى لو الهاتف مقفل
            </div>
          </div>
          <button
            type="button"
            onClick={() => enableNotifications()}
            className="px-5 py-2 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-xs font-extrabold transition-colors shrink-0 cursor-pointer"
          >
            تفعيل الإشعارات
          </button>
        </div>
      )}

      {/* 1. بطاقة رأس الملف الشخصي — نظيفة ومرتبة بدون دائرة صورة */}
      <div className="bg-white rounded-3xl border border-[#E5EAE2] overflow-hidden">
        {/* شريط علوي ناعم بلون السيج */}
        <div className="bg-[#E7EEE4]/75 px-6 py-5 border-b border-[#E5EAE2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#173D32]">{app.fullName}</h1>
            <p className="text-xs sm:text-sm text-[#7C8980]">
              {app.degree} {app.department} • {app.university}
            </p>
          </div>
          <div className="self-start sm:self-center shrink-0">
            <StatusBadge status={app.status} />
          </div>
        </div>

        {/* شريط المعلومات المختصرة + أزرار الإجراء */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-3 divide-x divide-x-reverse divide-[#E5EAE2] py-3 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] text-center">
            <div className="px-2">
              <div className="text-xs sm:text-sm font-mono font-extrabold text-[#173D32] truncate">
                {app.id}
              </div>
              <div className="text-[11px] text-[#7C8980] mt-0.5">رقم الطلب</div>
            </div>
            <div className="px-2">
              <div className="text-xs sm:text-sm font-extrabold text-[#173D32]">
                {app.graduationYear}
              </div>
              <div className="text-[11px] text-[#7C8980] mt-0.5">سنة التخرج</div>
            </div>
            <div className="px-2">
              <div className="text-xs sm:text-sm font-extrabold text-[#173D32] truncate">
                {app.area}
              </div>
              <div className="text-[11px] text-[#7C8980] mt-0.5">الإقامة</div>
            </div>
          </div>

          {(canEdit || canCancel) && !isEditing && (
            <div className="flex items-center gap-2.5">
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    app.status === 'NEEDS_COMPLETION'
                      ? 'bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32]'
                      : 'bg-[#E7EEE4] hover:bg-[#dce6d8] text-[#173D32]'
                  }`}
                >
                  <Edit3 className="w-4 h-4" />
                  <span>
                    {app.status === 'NEEDS_COMPLETION' ? 'استكمال البيانات' : 'تعديل الملف'}
                  </span>
                </button>
              )}

              {canCancel && (
                <button
                  type="button"
                  onClick={() => setConfirmCancelOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-[#F7F8F3] hover:bg-rose-50 text-[#7C8980] hover:text-rose-700 border border-[#E5EAE2] hover:border-rose-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                >
                  إلغاء الطلب
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. ردود وملاحظات إدارة البلدية (تظهر كل الردود المرسلة من الأحدث للأقدم) */}
      {((app.adminReplies && app.adminReplies.length > 0) ||
        app.adminNotes ||
        app.status === 'NEEDS_COMPLETION') && (
        <div
          className={`rounded-3xl p-5 border space-y-3 ${
            app.status === 'NEEDS_COMPLETION'
              ? 'bg-rose-50/75 border-rose-200'
              : 'bg-[#E7EEE4]/70 border-[#E5EAE2]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                  app.status === 'NEEDS_COMPLETION'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-white text-[#173D32]'
                }`}
              >
                <MessageSquare className="w-4 h-4" />
              </div>
              <h2
                className={`text-sm font-extrabold ${
                  app.status === 'NEEDS_COMPLETION' ? 'text-rose-900' : 'text-[#173D32]'
                }`}
              >
                {app.status === 'NEEDS_COMPLETION'
                  ? 'مطلوب تعديل / استكمال من الإدارة'
                  : 'ردود إدارة البلدية'}
              </h2>
            </div>

            {app.adminReplies && app.adminReplies.length > 1 && (
              <span className="px-2.5 py-0.5 rounded-full bg-white text-[#173D32] text-xs font-extrabold">
                {app.adminReplies.length} ردود
              </span>
            )}
          </div>

          <div className="space-y-2">
            {app.adminReplies && app.adminReplies.length > 0 ? (
              app.adminReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="p-3.5 rounded-2xl bg-white/90 border border-[#E5EAE2] space-y-1"
                >
                  <p className="text-xs sm:text-sm text-[#1D2923] leading-relaxed">
                    {reply.text}
                  </p>
                  <div className="text-[11px] text-[#7C8980] font-mono">
                    {reply.date}
                    {reply.time ? ` • ${reply.time}` : ''}
                  </div>
                </div>
              ))
            ) : (
              <p
                className={`text-xs sm:text-sm leading-relaxed ${
                  app.status === 'NEEDS_COMPLETION' ? 'text-rose-800' : 'text-[#1D2923]'
                }`}
              >
                {app.adminNotes || 'يرجى مراجعة بياناتك ومرفقاتك وتصحيح المطلوب.'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 3. بطاقة مسار حالة الطلب المتصل */}
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-5 sm:p-6">
        <div className="relative flex items-start justify-between">
          <div
            className="absolute top-5 right-10 left-10 h-0.5 bg-[#E5EAE2]"
            aria-hidden="true"
          />
          <div
            className="absolute top-5 right-10 h-0.5 bg-[#173D32] transition-all duration-300"
            style={{
              width:
                app.status === 'COMPLETED'
                  ? 'calc(100% - 5rem)'
                  : app.status === 'UNDER_REVIEW' || app.status === 'NEEDS_COMPLETION'
                  ? 'calc(50% - 2.5rem)'
                  : '0%',
            }}
            aria-hidden="true"
          />

          {trackerSteps.map((item, idx) => {
            const Icon = item.icon
            const isDone = item.state === 'done'
            const isCurrent = item.state === 'current'
            const isWarning = item.state === 'warning'

            const circleClass = isDone
              ? 'bg-[#173D32] text-white border-[#173D32]'
              : isWarning
              ? 'bg-rose-600 text-white border-rose-600 ring-4 ring-rose-100'
              : isCurrent
              ? 'bg-[#FFD60A] text-[#173D32] border-[#FFD60A] ring-4 ring-[#FFD60A]/25'
              : 'bg-[#F7F8F3] text-[#7C8980] border-[#E5EAE2]'

            return (
              <div
                key={idx}
                className="relative z-10 flex flex-col items-center text-center w-1/3 px-1"
              >
                <div
                  className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all ${circleClass}`}
                >
                  {isDone ? <Check className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                </div>
                <div
                  className={`mt-2 text-xs font-bold ${
                    isWarning
                      ? 'text-rose-700'
                      : isDone || isCurrent
                      ? 'text-[#173D32]'
                      : 'text-[#7C8980]'
                  }`}
                >
                  {item.title}
                </div>
                <div className="text-[11px] text-[#7C8980] mt-0.5">{item.subtitle}</div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 4. إما نموذج التعديل أو تبويبات البروفايل */}
      {isEditing && canEdit ? (
        <form
          onSubmit={handleRequestSaveEdit}
          className="bg-white rounded-3xl border-2 border-[#173D32]/25 p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E5EAE2]">
            <h2 className="text-base font-extrabold text-[#173D32]">تعديل الملف الشخصي</h2>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="p-1.5 rounded-full text-[#7C8980] hover:bg-[#F7F8F3] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {editError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{editError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#1D2923] mb-1">رقم الهاتف</label>
              <input
                type="tel"
                dir="ltr"
                value={editForm.phone}
                onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                className={`${inputClass} text-right`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D2923] mb-1">
                المنطقة / محل الإقامة
              </label>
              <select
                value={editForm.area}
                onChange={(e) => setEditForm({ ...editForm, area: e.target.value })}
                className={inputClass}
              >
                {areas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#1D2923] mb-1">
                العنوان <span className="text-[#7C8980] font-normal">(اختياري)</span>
              </label>
              <input
                type="text"
                value={editForm.address}
                onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                placeholder="اختياري"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D2923] mb-1">المؤهل العلمي</label>
              <select
                value={editForm.degree}
                onChange={(e) => setEditForm({ ...editForm, degree: e.target.value })}
                className={inputClass}
              >
                {DEGREE_LEVELS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D2923] mb-1">سنة التخرج</label>
              <select
                value={editForm.graduationYear}
                onChange={(e) => setEditForm({ ...editForm, graduationYear: e.target.value })}
                className={inputClass}
              >
                {GRADUATION_YEARS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#1D2923] mb-1">الجامعة</label>
              <select
                value={editForm.university}
                onChange={(e) => setEditForm({ ...editForm, university: e.target.value })}
                className={inputClass}
              >
                {universities.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            {editForm.university === 'أخرى' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#1D2923] mb-1">اسم الجامعة</label>
                <input
                  type="text"
                  value={editForm.otherUniversity}
                  onChange={(e) => setEditForm({ ...editForm, otherUniversity: e.target.value })}
                  className={inputClass}
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#1D2923] mb-1">الكلية</label>
              <input
                type="text"
                value={editForm.faculty}
                onChange={(e) => setEditForm({ ...editForm, faculty: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1D2923] mb-1">القسم / التخصص</label>
              <input
                type="text"
                value={editForm.department}
                onChange={(e) => setEditForm({ ...editForm, department: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#1D2923] mb-1">
                التقدير أو المعدل (اختياري)
              </label>
              <input
                type="text"
                value={editForm.gpa}
                onChange={(e) => setEditForm({ ...editForm, gpa: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="text-xs font-bold text-[#173D32]">المرفقات:</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { key: 'cv', label: 'السيرة الذاتية' },
                { key: 'certificate', label: 'شهادة التخرج *' },
                { key: 'additional', label: 'مستند إضافي' },
              ].map((doc) => (
                <div
                  key={doc.key}
                  className="p-3 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] space-y-2 text-xs"
                >
                  <div className="font-bold text-[#1D2923]">{doc.label}</div>
                  {uploadingField === doc.key ? (
                    <div className="flex items-center gap-1.5 text-[#173D32] py-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>جاري الرفع...</span>
                    </div>
                  ) : getFileMeta(editForm[doc.key]).name ? (
                    <div className="flex items-center justify-between gap-1.5 bg-white rounded-xl px-2.5 py-1.5 border border-[#E5EAE2]">
                      <span className="truncate text-[#173D32] font-medium">
                        {getFileMeta(editForm[doc.key]).name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditForm({ ...editForm, [doc.key]: null })}
                        className="text-rose-600 p-0.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#173D32] text-white font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع ملف</span>
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => handleFileChange(doc.key, e)}
                      />
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5EAE2] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-5 py-2.5 rounded-full bg-[#F7F8F3] text-[#173D32] border border-[#E5EAE2] text-xs font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-xs font-extrabold cursor-pointer transition-colors"
            >
              <Check className="w-4 h-4" />
              <span>حفظ التعديلات</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="bg-white rounded-3xl border border-[#E5EAE2] overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#E5EAE2] bg-[#F7F8F3]/60 p-1.5 gap-1">
            {[
              { id: 'personal', label: 'الشخصية', icon: User },
              { id: 'academic', label: 'العلمية', icon: GraduationCap },
              { id: 'files', label: 'المرفقات', icon: FileText },
            ].map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#173D32] text-white shadow-2xs'
                      : 'text-[#7C8980] hover:text-[#173D32]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="p-5 sm:p-6">
            {activeTab === 'personal' && (
              <dl className="divide-y divide-[#E5EAE2]">
                <ProfileRow icon={User} label="الاسم الكامل" value={app.fullName} />
                <ProfileRow icon={Phone} label="رقم الهاتف" value={app.phone} dir="ltr" />
                <ProfileRow icon={Mail} label="البريد الإلكتروني" value={app.email || 'غير مضاف'} dir={app.email ? 'ltr' : undefined} />
                <ProfileRow icon={MapPin} label="منطقة الإقامة" value={app.area} />
                <ProfileRow icon={MapPin} label="العنوان" value={app.address || 'غير مضاف'} />
              </dl>
            )}

            {activeTab === 'academic' && (
              <dl className="divide-y divide-[#E5EAE2]">
                <ProfileRow label="المؤهل العلمي" value={app.degree} />
                <ProfileRow label="الجامعة" value={app.university} />
                <ProfileRow label="الكلية" value={app.faculty} />
                <ProfileRow label="القسم / التخصص" value={app.department} />
                <ProfileRow label="سنة التخرج" value={app.graduationYear} />
                <ProfileRow label="التقدير / المعدل" value={app.gpa || 'غير محدد'} />
              </dl>
            )}

            {activeTab === 'files' && (
              <div className="space-y-2.5">
                <AttachmentRow label="السيرة الذاتية (CV)" file={app.files?.cv} />
                <AttachmentRow label="شهادة أو إفادة التخرج" file={app.files?.certificate} />
                <AttachmentRow label="مستندات إضافية" file={app.files?.additional} optional />
              </div>
            )}
          </div>
        </div>
      )}

      {/* نافذة تأكيد حفظ التعديلات */}
      <ConfirmModal
        open={confirmSaveOpen}
        title="تأكيد حفظ التعديلات"
        message="هل أنت متأكد من حفظ التعديلات الجديدة على بيانات طلبك؟"
        confirmLabel="نعم، حفظ التعديلات"
        cancelLabel="تراجع"
        onConfirm={handleConfirmSaveEdit}
        onCancel={() => setConfirmSaveOpen(false)}
      />

      {/* نافذة تأكيد إلغاء الطلب */}
      <ConfirmModal
        open={confirmCancelOpen}
        title="تأكيد إلغاء الطلب"
        message="سيتم حذف طلبك نهائياً من المنظومة ومن لوحة إدارة البلدية. هل أنت متأكد؟"
        confirmLabel="نعم، إلغاء الطلب"
        cancelLabel="تراجع"
        danger
        onConfirm={handleConfirmCancelApp}
        onCancel={() => setConfirmCancelOpen(false)}
      />
    </div>
  )
}

function ProfileRow({ icon: Icon, label, value, dir }) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <dt className="flex items-center gap-2 text-xs sm:text-sm text-[#7C8980] shrink-0">
        {Icon && <Icon className="w-4 h-4 text-[#173D32]/70" />}
        <span>{label}</span>
      </dt>
      <dd className="text-xs sm:text-sm font-bold text-[#1D2923] text-left break-all" dir={dir}>
        {value}
      </dd>
    </div>
  )
}

function AttachmentRow({ label, file, optional }) {
  const { name, url } = getFileMeta(file)

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm">
      <div className="flex items-center gap-2.5 truncate">
        <div className="w-8 h-8 rounded-xl bg-white border border-[#E5EAE2] text-[#173D32] flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </div>
        <div className="truncate">
          <div className="font-bold text-[#173D32]">{label}</div>
          <div className="text-xs text-[#7C8980] truncate">
            {name || (optional ? 'لم يُرفق (اختياري)' : 'غير مرفق')}
          </div>
        </div>
      </div>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#173D32] hover:bg-[#112F26] text-white text-[11px] font-bold shrink-0 transition-colors"
        >
          <span>عرض</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      ) : name ? (
        <span className="px-2.5 py-1 rounded-full bg-[#E7EEE4] text-[#173D32] text-[11px] font-bold shrink-0">
          مرفق
        </span>
      ) : null}
    </div>
  )
}
