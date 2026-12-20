import React from 'react'
import { useNavigate } from 'react-router-dom'
import { BellRing, X } from 'lucide-react'
import { useApp } from '../../context/AppContext'

export default function NotificationToast() {
  const { activeToast, dismissToast } = useApp()
  const navigate = useNavigate()

  if (!activeToast) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:w-96 z-50 print:hidden" dir="rtl">
      <div className="bg-[#173D32] text-white rounded-3xl p-4 shadow-2xl border border-[#36BFA1]/30 flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-[#FFD60A] text-[#173D32] flex items-center justify-center shrink-0">
          <BellRing className="w-5 h-5" />
        </div>

        <button
          type="button"
          onClick={() => {
            const target = activeToast.url
            dismissToast()
            if (target) navigate(target)
          }}
          className="flex-1 text-right min-w-0 cursor-pointer"
        >
          <div className="text-sm font-extrabold text-white truncate">{activeToast.title}</div>
          <p className="text-xs text-[#E7EEE4] mt-0.5 line-clamp-2 leading-relaxed">
            {activeToast.body}
          </p>
        </button>

        <button
          type="button"
          onClick={dismissToast}
          className="p-1 rounded-full text-white/70 hover:text-white cursor-pointer shrink-0"
          aria-label="إغلاق"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
