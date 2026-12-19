import React from 'react'

export default function ConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'تأكيد',
  cancelLabel = 'تراجع',
  danger = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-[#173D32]/35 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-3xl border border-[#E5EAE2] max-w-sm w-full p-6 space-y-5 shadow-xl text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="space-y-1.5">
          <h3 className="text-lg font-extrabold text-[#173D32]">{title}</h3>
          <p className="text-xs sm:text-sm text-[#7C8980] leading-relaxed">{message}</p>
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                : 'bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32]'
            }`}
          >
            {confirmLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-full bg-[#F7F8F3] hover:bg-[#E7EEE4] text-[#173D32] border border-[#E5EAE2] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
