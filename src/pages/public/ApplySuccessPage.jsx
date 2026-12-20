import React, { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { CheckCircle2, Copy, Check } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import ConfirmModal from '../../components/ui/ConfirmModal'

export default function ApplySuccessPage() {
  const { currentUserApplication, deleteApplication } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const [copied, setCopied] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const applicationId =
    location.state?.applicationId || currentUserApplication?.id || null

  if (!applicationId) {
    return <Navigate to="/dashboard" replace />
  }

  const handleCopy = () => {
    navigator.clipboard?.writeText(applicationId)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDone = () => {
    navigate('/dashboard', { replace: true })
  }

  const handleConfirmDelete = async () => {
    setConfirmCancel(false)
    await deleteApplication(applicationId)
    navigate('/dashboard', { replace: true })
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-7 sm:p-9 text-center space-y-6 shadow-xs">
        <div className="w-16 h-16 rounded-full bg-[#E7EEE4] text-[#173D32] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-[#173D32]">
            تم إرسال طلبك بنجاح
          </h1>
          <p className="text-sm text-[#7C8980] leading-relaxed">
            تم استلام طلبك بنجاح، وسيتم مراجعته والرد عليك من قبل إدارة بلدية الماية.
          </p>
        </div>

        {/* رقم الطلب */}
        <div className="rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] p-4 space-y-1.5">
          <div className="text-xs font-semibold text-[#7C8980]">رقم الطلب</div>
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl font-mono font-black text-[#173D32] tracking-wider">
              {applicationId}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="p-2 rounded-xl bg-white border border-[#E5EAE2] hover:border-[#173D32] text-[#173D32] transition-colors cursor-pointer"
              title="نسخ رقم الطلب"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          {copied && <div className="text-xs font-bold text-[#173D32]">تم النسخ</div>}
        </div>

        {/* أزرار مختصرة: تم / إلغاء الطلب */}
        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleDone}
            className="flex-1 py-3 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-sm font-extrabold transition-colors cursor-pointer"
          >
            تم
          </button>
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="flex-1 py-3 rounded-full bg-[#F7F8F3] hover:bg-rose-50 text-[#7C8980] hover:text-rose-700 border border-[#E5EAE2] hover:border-rose-200 text-sm font-bold transition-colors cursor-pointer"
          >
            إلغاء الطلب
          </button>
        </div>
      </div>

      {/* نافذة تأكيد إلغاء الطلب */}
      <ConfirmModal
        open={confirmCancel}
        title="تأكيد إلغاء الطلب"
        message="سيتم حذف طلبك نهائياً من المنظومة ومن لوحة إدارة البلدية. هل أنت متأكد؟"
        confirmLabel="نعم، إلغاء الطلب"
        cancelLabel="تراجع"
        danger
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  )
}
