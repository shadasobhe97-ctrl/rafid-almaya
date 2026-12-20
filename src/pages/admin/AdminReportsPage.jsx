import React, { useState, useMemo } from 'react'
import { Download, Printer, RotateCcw } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { STATUS_META } from '../../components/ui/StatusBadge'
import rafidLogo from '../../assets/rafid-logo.png'

export default function AdminReportsPage() {
  const { applications, areas } = useApp()

  const [statusFilter, setStatusFilter] = useState('ALL')
  const [areaFilter, setAreaFilter] = useState('ALL')
  const [uniFilter, setUniFilter] = useState('ALL')
  const [yearFilter, setYearFilter] = useState('ALL')

  const options = useMemo(() => {
    const unis = Array.from(new Set(applications.map((a) => a.university).filter(Boolean)))
    const years = Array.from(
      new Set(applications.map((a) => String(a.graduationYear)).filter(Boolean))
    ).sort((a, b) => Number(b) - Number(a))
    return { unis, years }
  }, [applications])

  const filtered = useMemo(() => {
    return applications.filter((app) => {
      const okStatus = statusFilter === 'ALL' || app.status === statusFilter
      const okArea = areaFilter === 'ALL' || app.area === areaFilter
      const okUni = uniFilter === 'ALL' || app.university === uniFilter
      const okYear = yearFilter === 'ALL' || String(app.graduationYear) === yearFilter
      return okStatus && okArea && okUni && okYear
    })
  }, [applications, statusFilter, areaFilter, uniFilter, yearFilter])

  const summary = useMemo(() => {
    const total = filtered.length
    const completed = filtered.filter((a) => a.status === 'COMPLETED').length
    const underReview = filtered.filter((a) => a.status === 'UNDER_REVIEW').length
    const newCount = filtered.filter((a) => a.status === 'NEW').length
    const needs = filtered.filter((a) => a.status === 'NEEDS_COMPLETION').length

    const bySpec = {}
    filtered.forEach((a) => {
      const k = a.department || 'أخرى'
      bySpec[k] = (bySpec[k] || 0) + 1
    })
    const specs = Object.entries(bySpec).sort((a, b) => b[1] - a[1])

    return { total, completed, underReview, newCount, needs, specs }
  }, [filtered])

  const hasFilters =
    statusFilter !== 'ALL' ||
    areaFilter !== 'ALL' ||
    uniFilter !== 'ALL' ||
    yearFilter !== 'ALL'

  const resetFilters = () => {
    setStatusFilter('ALL')
    setAreaFilter('ALL')
    setUniFilter('ALL')
    setYearFilter('ALL')
  }

  // تصدير ملف CSV متوافق تماماً مع Excel بالعربية (UTF-8 BOM)
  const handleExportCSV = () => {
    const headers = [
      'الاسم الكامل',
      'رقم الهاتف',
      'البريد الإلكتروني',
      'منطقة الإقامة',
      'العنوان',
      'المؤهل العلمي',
      'الجامعة',
      'الكلية',
      'التخصص',
      'سنة التخرج',
      'التقدير',
      'حالة الطلب',
      'تاريخ التقديم',
    ]

    const escapeCell = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`

    const rows = filtered.map((app) => [
      escapeCell(app.fullName),
      escapeCell(app.phone),
      escapeCell(app.email),
      escapeCell(app.area),
      escapeCell(app.address),
      escapeCell(app.degree),
      escapeCell(app.university),
      escapeCell(app.faculty),
      escapeCell(app.department),
      escapeCell(app.graduationYear),
      escapeCell(app.gpa || ''),
      escapeCell(STATUS_META[app.status]?.label || app.status),
      escapeCell(app.submissionDate),
    ])

    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `تقرير_خريجي_بلدية_الماية_${new Date().toISOString().slice(0, 10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  const selectClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm text-[#1D2923] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors'

  return (
    <div className="space-y-5">
      {/* شريط الفلاتر وأزرار التصدير والطباعة (يُخفى تلقائياً عند الطباعة) */}
      <div className="print:hidden bg-white rounded-3xl border border-[#E5EAE2] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filtered.length === 0}
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-extrabold transition-colors ${
                filtered.length > 0
                  ? 'bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] cursor-pointer'
                  : 'bg-[#E7EEE4] text-[#7C8980] cursor-not-allowed'
              }`}
            >
              <Download className="w-4 h-4" />
              <span>تصدير Excel / CSV</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#173D32] hover:bg-[#112F26] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة التقرير</span>
            </button>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#E7EEE4] hover:bg-[#FFD60A] text-[#173D32] text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-[#E5EAE2]">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={selectClass}
            aria-label="حالة الطلب"
          >
            <option value="ALL">كل الحالات</option>
            <option value="NEW">طلب جديد</option>
            <option value="UNDER_REVIEW">قيد المراجعة</option>
            <option value="NEEDS_COMPLETION">يحتاج تعديل</option>
            <option value="COMPLETED">مكتمل المراجعة</option>
          </select>

          <select
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className={selectClass}
            aria-label="المحلة"
          >
            <option value="ALL">كل المحلات</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>

          <select
            value={uniFilter}
            onChange={(e) => setUniFilter(e.target.value)}
            className={selectClass}
            aria-label="الجامعة"
          >
            <option value="ALL">كل الجامعات</option>
            {options.unis.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(e.target.value)}
            className={selectClass}
            aria-label="سنة التخرج"
          >
            <option value="ALL">كل سنوات التخرج</option>
            {options.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* وثيقة التقرير الرسمي القابل للطباعة */}
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-6 sm:p-8 space-y-6 print:border-none print:p-0">
        {/* ترويسة التقرير */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 border-b border-[#E5EAE2]">
          <div className="text-center sm:text-right space-y-0.5">
            <div className="text-xs font-bold text-[#7C8980]">دولة ليبيا • بلدية الماية</div>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#173D32]">
              التقرير الإحصائي للخريجين
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-xs text-[#7C8980] font-mono">
              {new Date().toISOString().slice(0, 10)}
            </div>
            <img
              src={rafidLogo}
              alt="رافد"
              className="h-10 w-auto object-contain mix-blend-multiply select-none"
            />
          </div>
        </div>

        {/* ملخص الأرقام */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="p-4 rounded-2xl bg-[#173D32] text-white">
            <div className="text-2xl font-black">{summary.total}</div>
            <div className="text-xs text-[#E7EEE4] mt-1">الإجمالي</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#E7EEE4] text-[#173D32]">
            <div className="text-2xl font-black">{summary.completed}</div>
            <div className="text-xs font-bold mt-1">مكتملة</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#36BFA1]/20 text-[#173D32]">
            <div className="text-2xl font-black">{summary.underReview}</div>
            <div className="text-xs font-bold mt-1">قيد المراجعة</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#FFD60A]/30 text-[#173D32]">
            <div className="text-2xl font-black">{summary.newCount}</div>
            <div className="text-xs font-bold mt-1">جديدة</div>
          </div>
        </div>

        {/* توزيع التخصصات في التقرير */}
        {summary.specs.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-extrabold text-[#173D32]">ملخص التخصصات</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {summary.specs.map(([spec, count]) => (
                <div
                  key={spec}
                  className="px-4 py-2.5 rounded-2xl bg-[#F7F8F3] border border-[#E5EAE2] flex items-center justify-between gap-2 text-xs sm:text-sm"
                >
                  <span className="font-bold text-[#1D2923] truncate">{spec}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E7EEE4] text-[#173D32] text-xs font-extrabold shrink-0">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* جدول معاينة الخريجين المشمولين بالتقرير */}
        <div className="space-y-3">
          <h3 className="text-sm font-extrabold text-[#173D32]">
            كشف الخريجين ({filtered.length})
          </h3>

          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#7C8980] bg-[#F7F8F3] rounded-2xl">
              لا توجد بيانات مطابقة للتصفية الحالية.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[#E5EAE2]">
              <table className="w-full text-right text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#E7EEE4]/60 text-[#173D32] border-b border-[#E5EAE2] font-extrabold">
                    <th className="py-3 px-4">الاسم</th>
                    <th className="py-3 px-4">التخصص</th>
                    <th className="py-3 px-4">الجامعة</th>
                    <th className="py-3 px-4">السنة</th>
                    <th className="py-3 px-4">المحلة</th>
                    <th className="py-3 px-4">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAE2]">
                  {filtered.map((app) => (
                    <tr key={app.id} className="hover:bg-[#F7F8F3]">
                      <td className="py-3 px-4 font-bold text-[#173D32]">{app.fullName}</td>
                      <td className="py-3 px-4 text-[#1D2923]">{app.department}</td>
                      <td className="py-3 px-4 text-[#7C8980]">{app.university}</td>
                      <td className="py-3 px-4 font-mono text-[#7C8980]">{app.graduationYear}</td>
                      <td className="py-3 px-4 text-[#1D2923]">{app.area}</td>
                      <td className="py-3 px-4 font-bold text-[#173D32]">
                        {STATUS_META[app.status]?.label || app.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
