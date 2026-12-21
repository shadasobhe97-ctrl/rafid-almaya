import React, { useState, useEffect } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowRight,
  User,
  GraduationCap,
  FileText,
  Send,
  CheckCircle2,
  X,
  MessageSquare,
  ExternalLink,
} from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { getFileMeta } from '../../services/cloudinary'
import StatusBadge, { STATUS_META } from '../../components/ui/StatusBadge'
import ConfirmModal from '../../components/ui/ConfirmModal'

const STATUS_OPTIONS = ['NEW', 'UNDER_REVIEW', 'NEEDS_COMPLETION', 'COMPLETED']

export default function AdminApplicationDetailsPage() {
  const { id } = useParams()
  const { applications, updateApplication, addAdminReply } = useApp()

  const app = applications.find((a) => a.id === id)

  const [activeTab, setActiveTab] = useState('personal') // 'personal' | 'academic' | 'files'
  const [selectedStatus, setSelectedStatus] = useState(app?.status || 'NEW')
  const [replyText, setReplyText] = useState('')
  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (app) {
      setSelectedStatus(app.status)
    }
  }, [app])

  if (!app) {
    return (
      <div className="max-w-md mx-auto py-14 text-center">
        <div className="bg-white rounded-3xl border border-[#E5EAE2] p-8 space-y-4">
          <h2 className="text-lg font-extrabold text-[#173D32]">الطلب غير موجود</h2>
          <Link
            to="/admin/applications"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-sm font-extrabold transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للطلبات</span>
          </Link>
        </div>
      </div>
    )
  }

  const replies = app.adminReplies || []
  const statusChanged = selectedStatus !== app.status

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const handleConfirmStatusChange = async () => {
    setConfirmStatusOpen(false)
    await updateApplication(app.docId || app.id, { status: selectedStatus })
    showToast(`تم تحديث الحالة إلى «${STATUS_META[selectedStatus]?.label}»`)
  }

  const handleSendReply = async (e) => {
    e.preventDefault()
    if (!replyText.trim()) return
    await addAdminReply(app.docId || app.id, replyText)
    setReplyText('')
    showToast('تم إرسال الرد إلى المتقدم')
  }

  return (
    <div className="space-y-5">
      {/* شريط العودة */}
      <div>
        <Link
          to="/admin/applications"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7C8980] hover:text-[#173D32] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>طلبات الخريجين</span>
        </Link>
      </div>

      {/* تنبيه نجاح خفيف */}
      {toast && (
        <div className="p-3.5 rounded-2xl bg-[#173D32] text-white text-xs sm:text-sm font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#FFD60A] shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast('')}
            className="text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* بطاقة الرأس + Dropdown تغيير الحالة */}
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#173D32]">{app.fullName}</h2>
            <StatusBadge status={app.status} />
          </div>
          <div className="text-xs sm:text-sm text-[#7C8980]">
            {app.degree} {app.department} • {app.area}
          </div>
        </div>

        {/* دروب داون تغيير الحالة */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="تغيير حالة الطلب"
            className="flex-1 md:w-52 px-4 py-2.5 rounded-full bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm font-bold text-[#173D32] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors cursor-pointer"
          >
            {STATUS_OPTIONS.map((key) => (
              <option key={key} value={key}>
                {STATUS_META[key].label}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!statusChanged}
            onClick={() => setConfirmStatusOpen(true)}
            className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-colors shrink-0 ${
              statusChanged
                ? 'bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] cursor-pointer'
                : 'bg-[#E7EEE4] text-[#7C8980] cursor-not-allowed'
            }`}
          >
            حفظ
          </button>
        </div>
      </div>

      {/* توزيع نظيف: تفاصيل المتقدم بتبويبات (يمين) + سجل ردود الإدارة (يسار) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* بطاقة تفاصيل الخريج بـ 3 تبويبات مرتبة */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E5EAE2] overflow-hidden">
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
                      ? 'bg-[#173D32] text-white'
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
                <DetailRow label="الاسم الكامل" value={app.fullName} />
                <DetailRow label="رقم الهاتف" value={app.phone} dir="ltr" />
                <DetailRow label="البريد الإلكتروني" value={app.email || 'غير مضاف'} dir={app.email ? 'ltr' : undefined} />
                <DetailRow label="منطقة الإقامة" value={app.area} />
                <DetailRow label="العنوان" value={app.address || 'غير مضاف'} />
                <DetailRow label="تاريخ التقديم" value={app.submissionDate} dir="ltr" />
              </dl>
            )}

            {activeTab === 'academic' && (
              <dl className="divide-y divide-[#E5EAE2]">
                <DetailRow label="المؤهل العلمي" value={app.degree} />
                <DetailRow label="الجامعة" value={app.university} />
                <DetailRow label="الكلية" value={app.faculty} />
                <DetailRow label="التخصص" value={app.department} />
                <DetailRow label="سنة التخرج" value={app.graduationYear} />
                <DetailRow label="التقدير" value={app.gpa || 'غير محدد'} />
              </dl>
            )}

            {activeTab === 'files' && (
              <div className="space-y-2.5">
                <FileItem label="السيرة الذاتية" file={app.files?.cv} />
                <FileItem label="شهادة التخرج" file={app.files?.certificate} />
                <FileItem label="مستند إضافي" file={app.files?.additional} optional />
              </div>
            )}
          </div>
        </div>

        {/* بطاقة سجل الردود وإرسال رد جديد (تدعم أكثر من رد) */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E5EAE2] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5EAE2]">
            <h3 className="text-base font-extrabold text-[#173D32]">الردود</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E7EEE4] text-[#173D32] text-xs font-extrabold">
              {replies.length}
            </span>
          </div>

          {/* قائمة كل الردود المرسلة */}
          <div className="space-y-2.5 max-h-72 overflow-y-auto pl-1">
            {replies.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#7C8980] space-y-2">
                <MessageSquare className="w-6 h-6 mx-auto opacity-40" />
                <div>لا توجد ردود مرسلة بعد</div>
              </div>
            ) : (
              replies.map((reply) => (
                <div
                  key={reply.id}
                  className="p-3.5 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] space-y-1.5"
                >
                  <p className="text-xs sm:text-sm text-[#1D2923] leading-relaxed">{reply.text}</p>
                  <div className="text-[11px] text-[#7C8980] font-mono">
                    {reply.date}
                    {reply.time ? ` • ${reply.time}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* نموذج إرسال رد جديد */}
          <form onSubmit={handleSendReply} className="pt-3 border-t border-[#E5EAE2] space-y-2.5">
            <textarea
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="اكتب رداً جديداً للخريج..."
              className="w-full px-4 py-3 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm text-[#1D2923] placeholder:text-[#7C8980] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors resize-none"
            />
            <button
              type="submit"
              disabled={!replyText.trim()}
              className={`w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-xs sm:text-sm font-extrabold transition-colors ${
                replyText.trim()
                  ? 'bg-[#173D32] hover:bg-[#112F26] text-white cursor-pointer'
                  : 'bg-[#E7EEE4] text-[#7C8980] cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" />
              <span>إرسال الرد</span>
            </button>
          </form>
        </div>
      </div>

      {/* تأكيد تغيير الحالة */}
      <ConfirmModal
        open={confirmStatusOpen}
        title="تأكيد تغيير الحالة"
        message={`هل تريد تغيير حالة الطلب إلى «${STATUS_META[selectedStatus]?.label}»؟`}
        confirmLabel="نعم، حفظ"
        cancelLabel="تراجع"
        onConfirm={handleConfirmStatusChange}
        onCancel={() => setConfirmStatusOpen(false)}
      />
    </div>
  )
}

function DetailRow({ label, value, dir }) {
  return (
    <div className="py-3 flex items-center justify-between gap-4">
      <dt className="text-xs sm:text-sm text-[#7C8980] shrink-0">{label}</dt>
      <dd className="text-xs sm:text-sm font-bold text-[#1D2923] text-left break-all" dir={dir}>
        {value}
      </dd>
    </div>
  )
}

function FileItem({ label, file, optional }) {
  const { name, url } = getFileMeta(file)

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm">
      <div className="min-w-0">
        <div className="font-bold text-[#173D32]">{label}</div>
        <div className="text-xs text-[#7C8980] truncate">
          {name || (optional ? 'اختياري' : 'غير مرفق')}
        </div>
      </div>

      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#173D32] hover:bg-[#112F26] text-white text-xs font-bold shrink-0 transition-colors"
        >
          <span>عرض الملف</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      ) : (
        <span
          className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
            name
              ? 'bg-[#E7EEE4] text-[#173D32]'
              : optional
              ? 'bg-white text-[#7C8980] border border-[#E5EAE2]'
              : 'bg-rose-50 text-rose-700 border border-rose-200'
          }`}
        >
          {name ? 'مرفق' : optional ? 'اختياري' : 'ناقص'}
        </span>
      )}
    </div>
  )
}
