import React, { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, SlidersHorizontal, RotateCcw, ChevronLeft } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import StatusBadge from '../../components/ui/StatusBadge'

const STATUS_TABS = [
  { key: 'ALL', label: 'الكل' },
  { key: 'NEW', label: 'طلب جديد' },
  { key: 'UNDER_REVIEW', label: 'قيد المراجعة' },
  { key: 'NEEDS_COMPLETION', label: 'يحتاج تعديل' },
  { key: 'COMPLETED', label: 'مكتمل المراجعة' },
]

export default function AdminApplicationsPage() {
  const { applications, areas } = useApp()
  const navigate = useNavigate()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [specFilter, setSpecFilter] = useState('ALL')
  const [uniFilter, setUniFilter] = useState('ALL')
  const [yearFilter, setYearFilter] = useState('ALL')
  const [areaFilter, setAreaFilter] = useState('ALL')
  const [showFilters, setShowFilters] = useState(false)

  const filterOptions = useMemo(() => {
    const specs = Array.from(new Set(applications.map((a) => a.department).filter(Boolean)))
    const unis = Array.from(new Set(applications.map((a) => a.university).filter(Boolean)))
    const years = Array.from(
      new Set(applications.map((a) => String(a.graduationYear)).filter(Boolean))
    ).sort((a, b) => Number(b) - Number(a))
    return { specs, unis, years }
  }, [applications])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return applications.filter((app) => {
      const matchesSearch = !q || app.fullName.toLowerCase().includes(q)

      const matchesStatus = statusFilter === 'ALL' || app.status === statusFilter
      const matchesSpec = specFilter === 'ALL' || app.department === specFilter
      const matchesUni = uniFilter === 'ALL' || app.university === uniFilter
      const matchesYear = yearFilter === 'ALL' || String(app.graduationYear) === yearFilter
      const matchesArea = areaFilter === 'ALL' || app.area === areaFilter

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSpec &&
        matchesUni &&
        matchesYear &&
        matchesArea
      )
    })
  }, [applications, search, statusFilter, specFilter, uniFilter, yearFilter, areaFilter])

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'ALL' ||
    specFilter !== 'ALL' ||
    uniFilter !== 'ALL' ||
    yearFilter !== 'ALL' ||
    areaFilter !== 'ALL'

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('ALL')
    setSpecFilter('ALL')
    setUniFilter('ALL')
    setYearFilter('ALL')
    setAreaFilter('ALL')
  }

  const selectClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm text-[#1D2923] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors'

  return (
    <div className="space-y-5">
      {/* شريط البحث والتصفية */}
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7C8980] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم الخريج..."
              className="w-full pr-10 pl-4 py-2.5 rounded-full bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm text-[#1D2923] placeholder:text-[#7C8980] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((prev) => !prev)}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold border transition-colors cursor-pointer ${
                showFilters
                  ? 'bg-[#173D32] text-white border-[#173D32]'
                  : 'bg-[#F7F8F3] text-[#173D32] border-[#E5EAE2] hover:bg-[#E7EEE4]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>تصفية</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#E7EEE4] hover:bg-[#FFD60A] text-[#173D32] text-xs font-bold transition-colors cursor-pointer"
                title="إعادة ضبط"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">إعادة ضبط</span>
              </button>
            )}
          </div>
        </div>

        {/* أزرار الحالة السريعة */}
        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#173D32] text-white'
                    : 'bg-[#F7F8F3] text-[#7C8980] hover:bg-[#E7EEE4] hover:text-[#173D32]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* فلاتر متقدمة */}
        {showFilters && (
          <div className="pt-3 border-t border-[#E5EAE2] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <select
              value={specFilter}
              onChange={(e) => setSpecFilter(e.target.value)}
              className={selectClass}
              aria-label="التخصص"
            >
              <option value="ALL">كل التخصصات</option>
              {filterOptions.specs.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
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
              {filterOptions.unis.map((uni) => (
                <option key={uni} value={uni}>
                  {uni}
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
              {filterOptions.years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>

            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className={selectClass}
              aria-label="منطقة الإقامة"
            >
              <option value="ALL">كل المحلات</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* عرض الطلبات المختصر (المعلومات الأساسية فقط، والتفاصيل عند فتح الطلب) */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E5EAE2] p-12 text-center space-y-1.5">
          <div className="text-base font-extrabold text-[#173D32]">لا توجد نتائج مطابقة</div>
          <p className="text-xs text-[#7C8980]">جرّب تعديل البحث أو الفلاتر.</p>
        </div>
      ) : (
        <>
          {/* جدول مختصر ونظيف على الكمبيوتر والتابلت */}
          <div className="hidden md:block bg-white rounded-3xl border border-[#E5EAE2] overflow-hidden">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="bg-[#E7EEE4]/60 text-[#173D32] border-b border-[#E5EAE2] text-xs font-extrabold">
                  <th className="py-3.5 px-6">اسم الخريج</th>
                  <th className="py-3.5 px-4">التخصص</th>
                  <th className="py-3.5 px-4">الحالة</th>
                  <th className="py-3.5 px-6 w-14"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAE2]">
                {filtered.map((app) => (
                  <tr
                    key={app.id}
                    onClick={() => navigate(`/admin/applications/${app.id}`)}
                    className="hover:bg-[#F7F8F3] transition-colors cursor-pointer group"
                  >
                    <td className="py-4 px-6 font-extrabold text-[#173D32]">{app.fullName}</td>
                    <td className="py-4 px-4 text-sm text-[#1D2923]">{app.department}</td>
                    <td className="py-4 px-4">
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="py-4 px-6 text-left">
                      <ChevronLeft className="w-4 h-4 text-[#7C8980] group-hover:text-[#173D32] transition-colors inline-block" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="px-6 py-3 bg-[#F7F8F3] border-t border-[#E5EAE2] text-xs text-[#7C8980]">
              {filtered.length} من أصل {applications.length} طلب
            </div>
          </div>

          {/* بطاقات خفيفة ومختصرة للموبايل */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((app) => (
              <Link
                key={app.id}
                to={`/admin/applications/${app.id}`}
                className="flex items-center justify-between gap-3 bg-white rounded-2xl border border-[#E5EAE2] p-4 hover:border-[#173D32]/30 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-extrabold text-[#173D32] truncate">
                    {app.fullName}
                  </div>
                  <div className="text-xs text-[#7C8980] truncate">{app.department}</div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <StatusBadge status={app.status} />
                  <ChevronLeft className="w-4 h-4 text-[#7C8980]" />
                </div>
              </Link>
            ))}

            <div className="text-center text-xs text-[#7C8980] pt-1">
              {filtered.length} من أصل {applications.length} طلب
            </div>
          </div>
        </>
      )}
    </div>
  )
}
