// خدمة الإشعارات الشاملة لمنظومة روافد (صوت الإشعار + إشعارات المتصفح + Web Push في الخلفية)

const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY ||
  'BE7dLjoHL2V2TP6myGrOn74Y-_MeBQx9e4f52otP_qNPD4AG4Zreb6gOQt6AP9JCd5WXGFRNW3_HmczHsO8KjDY'

const PUSH_API_URL = (import.meta.env.VITE_PUSH_API_URL || '').trim()

let sharedAudioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx()
  }
  return sharedAudioCtx
}

export function unlockNotificationAudio() {
  try {
    const ctx = getAudioContext()
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }
  } catch {
    // ignore
  }
}

// تشغيل نغمة إشعار واضحة ونظيفة (نغمتين متناغمتين)
export function playNotificationSound() {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const now = ctx.currentTime
    const notes = [
      { freq: 880, start: 0, dur: 0.16, vol: 0.28 }, // A5
      { freq: 1174.66, start: 0.14, dur: 0.3, vol: 0.32 }, // D6
    ]

    notes.forEach(({ freq, start, dur, vol }) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + start)

      gain.gain.setValueAtTime(0.001, now + start)
      gain.gain.exponentialRampToValueAtTime(vol, now + start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + start)
      osc.stop(now + start + dur + 0.02)
    })
  } catch {
    // ignore
  }
}

export function isNotificationSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function isPushSupported() {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  )
}

export function isIOSNeedsHomeScreenInstall() {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent || ''
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream
  const isStandalone =
    window.navigator.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches
  return isIOS && !isStandalone
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return 'unsupported'
  return Notification.permission // 'default' | 'granted' | 'denied'
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = window.atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

// تسجيل Service Worker وانتظار تفعيله بالكامل (active) قبل أي اشتراك Push
export async function getReadyServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    await navigator.serviceWorker.register('/sw.js', { scope: '/' })
    const readyReg = await navigator.serviceWorker.ready
    return readyReg
  } catch {
    return null
  }
}

// طلب صلاحية الإشعارات + الاشتراك في Web Push بعد التأكد من تفعيل Service Worker
export async function requestAndSubscribePush() {
  unlockNotificationAudio()

  if (!isNotificationSupported()) {
    return { ok: false, reason: 'unsupported', subscription: null }
  }

  let permission = Notification.permission
  if (permission === 'default') {
    permission = await Notification.requestPermission()
  }

  if (permission !== 'granted') {
    return { ok: false, reason: permission, subscription: null }
  }

  playNotificationSound()

  if (!isPushSupported() || !VAPID_PUBLIC_KEY) {
    return { ok: true, reason: 'granted', subscription: null, pushError: 'unsupported_push' }
  }

  try {
    const reg = await getReadyServiceWorker()
    if (!reg || !reg.pushManager) {
      return { ok: true, reason: 'granted', subscription: null, pushError: 'no_sw' }
    }

    let sub = await reg.pushManager.getSubscription()
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      })
    }

    return { ok: true, reason: 'granted', subscription: sub.toJSON(), pushError: null }
  } catch (err) {
    return {
      ok: true,
      reason: 'granted',
      subscription: null,
      pushError: err?.message || 'subscribe_failed',
    }
  }
}

// جلب أو تجديد اشتراك Push بصمت لو الصلاحية ممنوحة مسبقاً
export async function getExistingPushSubscription() {
  if (!isPushSupported() || Notification.permission !== 'granted') return null
  try {
    const reg = await getReadyServiceWorker()
    if (!reg?.pushManager) return null
    let sub = await reg.pushManager.getSubscription()
    if (!sub && VAPID_PUBLIC_KEY) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      })
    }
    return sub ? sub.toJSON() : null
  } catch {
    return null
  }
}

// عرض إشعار نظام فوري + صوت
export async function showLocalNotification({ title, body, url = '/', tag = 'rafid-live' }) {
  playNotificationSound()

  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false
  }

  const options = {
    body,
    icon: '/rafid-icon.png',
    badge: '/rafid-icon.png',
    dir: 'rtl',
    lang: 'ar',
    silent: false,
    renotify: true,
    vibrate: [220, 100, 220],
    tag,
    data: { url },
  }

  try {
    const reg = await getReadyServiceWorker()
    if (reg && reg.showNotification) {
      await reg.showNotification(title, options)
      return true
    }
  } catch {
    // fallback below
  }

  try {
    const n = new Notification(title, options)
    n.onclick = () => {
      window.focus()
      if (url && window.location.pathname !== url) {
        window.location.assign(url)
      }
      n.close()
    }
    return true
  } catch {
    return false
  }
}

// إرسال إشعار Web Push الحقيقي للخلفية (حتى عند إغلاق المتصفح وقفل الهاتف)
export async function sendBackgroundPush({
  idToken,
  targetRole,
  targetUserId,
  title,
  body,
  url,
  tag,
}) {
  if (!PUSH_API_URL || !idToken) return { ok: false, skipped: true }

  try {
    const res = await fetch(PUSH_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        targetRole,
        targetUserId: targetUserId || null,
        title,
        body,
        url: url || '/',
        tag: tag || 'rafid-push',
      }),
    })
    return await res.json().catch(() => ({ ok: res.ok }))
  } catch {
    return { ok: false }
  }
}

export function isBackgroundPushConfigured() {
  return Boolean(PUSH_API_URL)
}
