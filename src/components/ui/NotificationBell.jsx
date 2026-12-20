import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, BellRing, Volume2, Trash2, Smartphone, X, AlertCircle } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import {
  isIOSNeedsHomeScreenInstall,
  unlockNotificationAudio,
} from '../../services/notifications'

export default function NotificationBell() {
  const {
    notifications,
    unreadNotificationsCount,
    notificationPermission,
    pushConnected,
    enableNotifications,
    sendTestNotification,
    markNotificationsRead,
    clearNotifications,
  } = useApp()

  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [enabling, setEnabling] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const containerRef = useRef(null)

  const iosNeedsInstall = isIOSNeedsHomeScreenInstall()

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleToggle = () => {
    unlockNotificationAudio()
    setOpen((prev) => {
      const next = !prev
      if (next && unreadNotificationsCount > 0) {
        markNotificationsRead()
      }
      return next
    })
  }

  const handleEnable = async () => {
    setEnabling(true)
    setStatusMsg('')
    try {
      const res = await enableNotifications()
      if (res.ok && res.saved) {
        setStatusMsg('تم تفعيل الإشعارات والصوت والربط بالخلفية بنجاح.')
      } else if (res.ok) {
        setStatusMsg('تم تفعيل الإشعارات والصوت على المتصفح.')
      } else if (res.reason === 'denied') {
        setStatusMsg(
          'الإشعارات محظورة في المتصفح: اضغط على أيقونة القفل بجانب الرابط فوق ← الإشعارات ← سماح.'
        )
      } else if (res.reason === 'default') {
        setStatusMsg('تم إغلاق نافذة الصلاحية بدون موافقة، اضغط «سماح» عند ظهورها.')
      } else {
        setStatusMsg('المتصفح الحالي لا يدعم إشعارات النظام.')
      }
    } finally {
      setEnabling(false)
    }
  }

  const handleTest = async () => {
    setStatusMsg('')
    const shown = await sendTestNotification()
    if (!shown && notificationPermission !== 'granted') {
      setStatusMsg('فعّل الإشعارات أولاً ليظهر التنبيه خارج الموقع أيضاً.')
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        className="relative p-2 rounded-full bg-[#F7F8F3] hover:bg-[#E7EEE4] text-[#173D32] border border-[#E5EAE2] transition-colors cursor-pointer"
        aria-label="الإشعارات"
        title="الإشعارات"
      >
        {notificationPermission === 'granted' ? (
          <BellRing className="w-4 h-4 sm:w-5 sm:h-5" />
        ) : (
          <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
        )}

        {unreadNotificationsCount > 0 && (
          <span className="absolute -top-1 -left-1 min-w-5 h-5 px-1 rounded-full bg-[#FFD60A] text-[#173D32] border-2 border-white text-[10px] font-black flex items-center justify-center">
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-80 max-w-[90vw] bg-white rounded-3xl border border-[#E5EAE2] shadow-xl z-50 overflow-hidden">
          {/* رأس القائمة */}
          <div className="px-4 py-3.5 bg-[#E7EEE4]/60 border-b border-[#E5EAE2] flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[#173D32]">الإشعارات</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTest}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E5EAE2] text-[11px] font-bold text-[#173D32] hover:bg-[#F7F8F3] cursor-pointer"
                title="تجربة الإشعار والصوت"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>تجربة إشعار</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full text-[#7C8980] hover:text-[#173D32] cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* حالة التفعيل + ربط الخلفية */}
          <div className="p-3.5 border-b border-[#E5EAE2] bg-[#F7F8F3]/70 space-y-2.5">
            {notificationPermission === 'denied' ? (
              <div className="p-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  الإشعارات محظورة في المتصفح. اضغط على أيقونة القفل 🔒 بجانب الرابط فوق ←{' '}
                  <strong>الإشعارات ← سماح (Allow)</strong> ثم أعد تحميل الصفحة.
                </span>
              </div>
            ) : notificationPermission !== 'granted' || !pushConnected ? (
              <button
                type="button"
                onClick={handleEnable}
                disabled={enabling}
                className="w-full py-2.5 px-4 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] disabled:opacity-60 text-[#173D32] text-xs font-extrabold transition-colors cursor-pointer"
              >
                {enabling
                  ? 'جاري التفعيل والربط...'
                  : notificationPermission === 'granted'
                  ? 'إكمال ربط إشعارات الخلفية'
                  : 'تفعيل الإشعارات الفورية مع الصوت'}
              </button>
            ) : (
              <div className="flex items-center justify-between text-xs text-[#173D32] font-bold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#36BFA1]" />
                  <span>الإشعارات الخلفية والصوت متصل ✓</span>
                </span>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={clearNotifications}
                    className="inline-flex items-center gap-1 text-[11px] text-[#7C8980] hover:text-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>مسح</span>
                  </button>
                )}
              </div>
            )}

            {statusMsg && (
              <p className="text-[11px] text-[#173D32] font-semibold leading-relaxed">
                {statusMsg}
              </p>
            )}

            {iosNeedsInstall && (
              <div className="p-2.5 rounded-2xl bg-white border border-[#E5EAE2] text-[11px] text-[#7C8980] flex items-start gap-2 leading-relaxed">
                <Smartphone className="w-4 h-4 text-[#173D32] shrink-0 mt-0.5" />
                <span>
                  على الآيفون: لتصلك الإشعارات حتى والهاتف مغلق، اضغط زر المشاركة ثم{' '}
                  <strong className="text-[#173D32]">إضافة إلى الشاشة الرئيسية</strong>.
                </span>
              </div>
            )}
          </div>

          {/* قائمة الإشعارات المحفوظة */}
          <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAE2]">
            {notifications.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-[#7C8980]">
                لا توجد إشعارات حالياً
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setOpen(false)
                    if (item.url) navigate(item.url)
                  }}
                  className={`w-full text-right px-4 py-3 hover:bg-[#F7F8F3] transition-colors space-y-1 cursor-pointer ${
                    item.read ? '' : 'bg-[#E7EEE4]/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#173D32]">{item.title}</span>
                    {!item.read && (
                      <span className="w-2 h-2 rounded-full bg-[#FFD60A] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#7C8980] leading-relaxed">{item.body}</p>
                  <div className="text-[10px] text-[#7C8980]/80 font-mono">{item.time}</div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
