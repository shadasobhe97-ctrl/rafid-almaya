import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, ArrowLeft } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import StatusBadge from '../../components/ui/StatusBadge'

// باليت ألوان الثيم الرسمي فقط (أخضر غابي + أخضر فاتح سيج + أصفر + Fresh Mint #36BFA1)
const THEME_CHART_COLORS = [
  '#173D32', // أخضر غابي
  '#36BFA1', // Fresh Mint
  '#FFD60A', // أصفر لافت
  '#265C4B', // أخضر متوسط متناغم
  '#8FC9B7', // نعناعي فاتح ناعم
  '#B8CEB4', // سيج متوسط
]

// منحنى SVG ناعم (Smooth Cubic Bézier Path)
function buildSmoothPath(points) {
  if (points.length === 0) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]
    const p1 = points[i + 1]
    const cx = (p0.x + p1.x) / 2
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`
  }
  return d
}

export default function AdminOverviewPage() {
  const { applications, areas } = useApp()
  const [hoveredYear, setHoveredYear] = useState(null)
  const [hoveredStatus, setHoveredStatus] = useState(null)

  const stats = useMemo(() => {
    const total = applications.length
    const countNew = applications.filter((a) => a.status === 'NEW').length
    const countUnderReview = applications.filter((a) => a.status === 'UNDER_REVIEW').length
    const countCompleted = applications.filter((a) => a.status === 'COMPLETED').length
    const countNeeds = applications.filter((a) => a.status === 'NEEDS_COMPLETION').length

    const bySpecialization = {}
    const byUniversity = {}
    const byYear = {}
    const byArea = {}

    applications.forEach((app) => {
      const spec = app.department || 'أخرى'
      bySpecialization[spec] = (bySpecialization[spec] || 0) + 1

      const uni = app.university || 'أخرى'
      byUniversity[uni] = (byUniversity[uni] || 0) + 1

      const yr = String(app.graduationYear || 2024)
      byYear[yr] = (byYear[yr] || 0) + 1

      const area = app.area || 'أخرى'
      byArea[area] = (byArea[area] || 0) + 1
    })

    const topSpecs = Object.entries(bySpecialization)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)

    const topUnis = Object.entries(byUniversity)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)

    const yearsList = Object.entries(byYear).sort((a, b) => Number(a[0]) - Number(b[0]))
    const maxYearCount = Math.max(...yearsList.map(([, c]) => c), 1)
    const maxUniCount = Math.max(...topUnis.map(([, c]) => c), 1)
    const maxSpecCount = Math.max(...topSpecs.map(([, c]) => c), 1)

    const areaList = areas
      .map((area) => [area, byArea[area] || 0])
      .sort((a, b) => b[1] - a[1])
    const maxAreaCount = Math.max(...areaList.map(([, c]) => c), 1)

    const statusSegments = [
      { key: 'COMPLETED', label: 'مكتملة المراجعة', count: countCompleted, color: '#173D32' },
      { key: 'UNDER_REVIEW', label: 'قيد المراجعة', count: countUnderReview, color: '#36BFA1' },
      { key: 'NEW', label: 'طلبات جديدة', count: countNew, color: '#FFD60A' },
      { key: 'NEEDS_COMPLETION', label: 'تحتاج تعديل', count: countNeeds, color: '#9AB5A8' },
    ]

    const completionRate = total > 0 ? Math.round((countCompleted / total) * 100) : 0

    return {
      total,
      completionRate,
      topSpecs,
      topUnis,
      yearsList,
      maxYearCount,
      maxUniCount,
      maxSpecCount,
      areaList,
      maxAreaCount,
      statusSegments,
    }
  }, [applications, areas])

  // حساب نقاط المنحنى الناعم لسنوات التخرج
  const areaChart = useMemo(() => {
    const width = 460
    const height = 175
    const padX = 32
    const padTop = 24
    const padBottom = 26
    const usableW = width - padX * 2
    const usableH = height - padTop - padBottom

    const list = stats.yearsList.length > 0 ? stats.yearsList : [['2025', 0]]
    const stepX = list.length > 1 ? usableW / (list.length - 1) : 0

    const points = list.map(([year, count], idx) => {
      const x = list.length > 1 ? padX + idx * stepX : width / 2
      const y = padTop + usableH - (count / stats.maxYearCount) * usableH
      return { year, count, x, y }
    })

    const linePath = buildSmoothPath(points)
    const baselineY = padTop + usableH
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`
        : ''

    return { width, height, padTop, baselineY, points, linePath, areaPath }
  }, [stats.yearsList, stats.maxYearCount])

  // حساب شرائح المخطط الدائري (Donut Chart)
  const donutSlices = useMemo(() => {
    const radius = 54
    const circumference = 2 * Math.PI * radius
    let cumulative = 0

    return stats.statusSegments.map((seg) => {
      const ratio = stats.total > 0 ? seg.count / stats.total : 0
      const dashLength = ratio * circumference
      const gap = seg.count > 0 ? 4 : 0
      const slice = {
        ...seg,
        pct: Math.round(ratio * 100),
        dasharray: `${Math.max(dashLength - gap, 0)} ${circumference}`,
        dashoffset: -cumulative,
      }
      cumulative += dashLength
      return slice
    })
  }, [stats.statusSegments, stats.total])

  const latestApplications = applications.slice(0, 5)

  return (
    <div className="space-y-5">
      {/* الصف 1: كرت إجمالي المتقدمين + كرت حالات الطلبات */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* كرت إجمالي المتقدمين */}
        <div className="lg:col-span-4 rounded-3xl bg-[#173D32] text-white p-6 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-[#36BFA1]/20 text-[#FFD60A] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="px-3 py-1 rounded-full bg-[#36BFA1]/20 text-[#E7EEE4] text-xs font-bold">
              {stats.completionRate}% مكتمل
            </span>
          </div>

          <div>
            <div className="text-4xl sm:text-5xl font-black leading-none">{stats.total}</div>
            <div className="text-sm font-bold text-[#E7EEE4]/90 mt-2">إجمالي المتقدمين</div>
          </div>

          <Link
            to="/admin/applications"
            className="inline-flex items-center justify-center gap-2 py-2.5 px-5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-xs sm:text-sm font-extrabold transition-colors"
          >
            <span>إدارة الطلبات</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>

        {/* كرت حالات الطلبات (مخطط دائري تفاعلي بألوان الثيم + Fresh Mint) */}
        <div className="lg:col-span-8 bg-white rounded-3xl border border-[#E5EAE2] p-6 flex flex-col justify-between gap-5">
          <h2 className="text-base font-extrabold text-[#173D32] pb-3 border-b border-[#E5EAE2]">
            حالات الطلبات
          </h2>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 flex-1">
            <div className="relative w-40 h-40 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r="54"
                  fill="none"
                  stroke="#E7EEE4"
                  strokeWidth="16"
                />
                {donutSlices.map((slice) => (
                  <circle
                    key={slice.key}
                    cx="70"
                    cy="70"
                    r="54"
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={hoveredStatus === slice.key ? '19' : '16'}
                    strokeDasharray={slice.dasharray}
                    strokeDashoffset={slice.dashoffset}
                    strokeLinecap="round"
                    onMouseEnter={() => setHoveredStatus(slice.key)}
                    onMouseLeave={() => setHoveredStatus(null)}
                    className="transition-all duration-200 cursor-pointer"
                  />
                ))}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-2">
                <span className="text-3xl font-black text-[#173D32]">
                  {hoveredStatus
                    ? stats.statusSegments.find((s) => s.key === hoveredStatus)?.count ?? 0
                    : stats.total}
                </span>
                <span className="text-[11px] font-bold text-[#7C8980] truncate max-w-full">
                  {hoveredStatus
                    ? stats.statusSegments.find((s) => s.key === hoveredStatus)?.label
                    : 'الإجمالي'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-md">
              {donutSlices.map((slice) => (
                <div
                  key={slice.key}
                  onMouseEnter={() => setHoveredStatus(slice.key)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  className={`p-3.5 rounded-2xl border transition-colors cursor-pointer ${
                    hoveredStatus === slice.key
                      ? 'bg-[#E7EEE4] border-[#173D32]/25'
                      : 'bg-[#E7EEE4]/45 border-[#E5EAE2]'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1D2923]">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate">{slice.label}</span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between">
                    <span className="text-xl font-black text-[#173D32]">{slice.count}</span>
                    <span className="text-xs font-bold text-[#7C8980]">{slice.pct}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* الصف 2: منحنى سنوات التخرج + أعمدة الجامعات */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E5EAE2] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAE2]">
            <h2 className="text-base font-extrabold text-[#173D32]">سنوات التخرج</h2>
            {hoveredYear && (
              <span className="px-3 py-1 rounded-full bg-[#FFD60A]/30 text-[#173D32] text-xs font-extrabold">
                دفعة {hoveredYear.year}: {hoveredYear.count}
              </span>
            )}
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${areaChart.width} ${areaChart.height}`}
              className="w-full h-48 overflow-visible"
              dir="ltr"
            >
              <defs>
                <linearGradient id="rafidMintGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#36BFA1" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#E7EEE4" stopOpacity="0.05" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((t) => {
                const y = areaChart.padTop + (areaChart.baselineY - areaChart.padTop) * t
                return (
                  <line
                    key={t}
                    x1="20"
                    x2={areaChart.width - 20}
                    y1={y}
                    y2={y}
                    stroke="#E5EAE2"
                    strokeDasharray="4 4"
                    strokeWidth="1"
                  />
                )
              })}

              <path d={areaChart.areaPath} fill="url(#rafidMintGrad)" />
              <path
                d={areaChart.linePath}
                fill="none"
                stroke="#36BFA1"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {areaChart.points.map((pt) => {
                const isActive = hoveredYear?.year === pt.year
                const isPeak = pt.count === stats.maxYearCount
                return (
                  <g
                    key={pt.year}
                    onMouseEnter={() => setHoveredYear(pt)}
                    onMouseLeave={() => setHoveredYear(null)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 7 : 5.5}
                      fill={isActive || isPeak ? '#FFD60A' : '#FFFFFF'}
                      stroke="#173D32"
                      strokeWidth="2.5"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="800"
                      fill="#173D32"
                    >
                      {pt.count}
                    </text>
                    <text
                      x={pt.x}
                      y={areaChart.height - 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#7C8980"
                    >
                      {pt.year}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        {/* أعمدة الجامعات بألوان الثيم + Fresh Mint + الأصفر */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E5EAE2] p-6 space-y-5">
          <h2 className="text-base font-extrabold text-[#173D32] pb-3 border-b border-[#E5EAE2]">
            الجامعات
          </h2>

          {stats.topUnis.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-sm text-[#7C8980]">
              لا توجد بيانات بعد
            </div>
          ) : (
            <div className="h-48 flex items-end justify-around gap-3 pt-3 px-1">
              {stats.topUnis.map(([uni, count], idx) => {
                const heightPct = Math.round((count / stats.maxUniCount) * 100)
                const color = THEME_CHART_COLORS[idx % THEME_CHART_COLORS.length]
                const shortName = uni.replace('جامعة ', '').replace('كلية ', '')
                return (
                  <div
                    key={uni}
                    className="flex-1 min-w-0 flex flex-col items-center gap-2 h-full justify-end group"
                    title={`${uni}: ${count}`}
                  >
                    <span className="text-xs font-extrabold text-[#173D32]">{count}</span>
                    <div className="w-full max-w-11 bg-[#E7EEE4]/70 rounded-2xl h-28 flex items-end overflow-hidden p-1">
                      <div
                        className="w-full rounded-xl transition-all duration-500 group-hover:opacity-85"
                        style={{
                          height: `${Math.max(heightPct, 18)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[#7C8980] truncate max-w-full text-center">
                      {shortName}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* الصف 3: التخصصات بروحها + المحلات بروحها */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* التخصصات */}
        <div className="bg-white rounded-3xl border border-[#E5EAE2] p-6 space-y-5">
          <h2 className="text-base font-extrabold text-[#173D32] pb-3 border-b border-[#E5EAE2]">
            التخصصات
          </h2>

          {stats.topSpecs.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#7C8980]">
              لا توجد بيانات بعد
            </div>
          ) : (
            <div className="space-y-3.5">
              {stats.topSpecs.map(([label, count], idx) => {
                const pct = Math.round((count / stats.maxSpecCount) * 100)
                const color = THEME_CHART_COLORS[idx % THEME_CHART_COLORS.length]
                return (
                  <div key={label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="font-bold text-[#1D2923] truncate">{label}</span>
                      <span className="text-xs font-extrabold text-[#173D32] shrink-0">{count}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#E7EEE4] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(pct, 12)}%`,
                          backgroundColor: color,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* المحلات */}
        <div className="bg-[#E7EEE4]/55 rounded-3xl border border-[#D8E5D4] p-6 space-y-5">
          <h2 className="text-base font-extrabold text-[#173D32] pb-3 border-b border-[#D8E5D4]">
            المحلات
          </h2>

          <div className="space-y-3.5">
            {stats.areaList.map(([area, count], idx) => {
              const pct = Math.round((count / stats.maxAreaCount) * 100)
              const color = idx === 0 ? '#FFD60A' : idx % 2 === 1 ? '#36BFA1' : '#173D32'
              return (
                <div key={area} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                    <span className="font-bold text-[#173D32] truncate">{area}</span>
                    <span className="text-xs font-extrabold text-[#173D32] shrink-0">{count}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-white overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: count > 0 ? `${Math.max(pct, 12)}%` : '0%',
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* الصف 4: أحدث الطلبات في صف كامل بروحها */}
      <div className="bg-white rounded-3xl border border-[#E5EAE2] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5EAE2] flex items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-[#173D32]">أحدث الطلبات</h2>
          <Link
            to="/admin/applications"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E7EEE4] hover:bg-[#FFD60A] text-[#173D32] text-xs font-extrabold transition-colors"
          >
            <span>عرض الكل</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-[#E5EAE2]">
          {latestApplications.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#7C8980]">
              لا توجد طلبات مسجلة بعد.
            </div>
          ) : (
            latestApplications.map((app) => (
              <Link
                key={app.id}
                to={`/admin/applications/${app.id}`}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#F7F8F3] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#173D32] truncate">
                    {app.fullName}
                  </div>
                  <div className="text-xs text-[#7C8980] truncate">
                    {app.department} • {app.university} • {app.area}
                  </div>
                </div>

                <div className="flex items-center justify-end shrink-0">
                  <StatusBadge status={app.status} />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
