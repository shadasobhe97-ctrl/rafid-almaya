import React from 'react'

export const STATUS_META = {
  NEW: {
    label: 'طلب جديد',
    className: 'bg-[#E7EEE4] text-[#173D32] border-[#173D32]/15',
    dotClass: 'bg-[#FFD60A]',
  },
  UNDER_REVIEW: {
    label: 'قيد المراجعة',
    className: 'bg-[#FFD60A]/25 text-[#173D32] border-[#FFD60A]/60',
    dotClass: 'bg-[#173D32]',
  },
  NEEDS_COMPLETION: {
    label: 'يحتاج إلى تعديل / استكمال',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
  },
  COMPLETED: {
    label: 'مكتمل المراجعة',
    className: 'bg-[#173D32] text-white border-[#173D32]',
    dotClass: 'bg-[#FFD60A]',
  },
}

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.NEW
  return (
    <span
      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold border ${meta.className}`}
    >
      <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
      <span>{meta.label}</span>
    </span>
  )
}
