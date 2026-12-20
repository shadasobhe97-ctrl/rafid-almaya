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

// فك قفل الصوت في المتصفح مع أول لمسة/نقرة للمستخدم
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

// تشغيل نغمة إشعار واضحة ونظيفة (نغمتين متناغمتين بدون الحاجة لملف صوتي خارجي)
export function playNotificationSound() {
  try {
    const ctx = getAudioContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const now = ctx.currentTime
    const notes = [
      { freq: 880, start: 0, dur: 0.16, vol: 0.24 }, // A5
      { freq: 1174.66, start: 0.14, dur: 0.28, vol: 0.28 }, // D6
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
    // ignore audio block errors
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

export async function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return null
  try {
    return await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  } catch {
    return null
  }
}

// طلب صلاحية الإشعارات + الاشتراك في Push للخلفية وإرجاع بيانات الاشتراك لحفظها في Firestore
export async function requestAndSubscribePush() {
  unlockNotificationAudio()

  if (!isNotificationSupported()) {
    return { ok: false, reason: 'unsupported' }
  }

  const permission = await Notification.requestPermission()
  if (permission !== 'granted') {
    return { ok: false, reason: permission }
  }

  playNotificationSound()

  if (!isPushSupported() || !VAPID_PUBLIC_KEY) {
    return { ok: true, subscription: null }
  }

  try {
    const reg = (await registerServiceWorker()) || (await navigator.serviceWorker.ready)
    if (!reg || !reg.pushManager) {
      return { ok: true, subscription: null }
    }

    let sub = await reg.pushManager.getSubscription()
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      })
    }

    return { ok: true, subscription: sub.toJSON() }
  } catch {
    // حتى لو فشل PushManager (مثلاً بيئة محلية)، تبقى إشعارات المتصفح والصوت مفعّلة
    return { ok: true, subscription: null }
  }
}

// الحصول على الاشتراك الحالي بصمت إن كانت الصلاحية ممنوحة مسبقاً
export async function getExistingPushSubscription() {
  if (!isPushSupported() || Notification.permission !== 'granted') return null
  try {
    const reg = (await registerServiceWorker()) || (await navigator.serviceWorker.ready)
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

// عرض إشعار فوري + صوت عندما يكون الموقع مفتوحاً أو في تبويب خلفي
export async function showLocalNotification({ title, body, url = '/', tag = 'rafid-live' }) {
  playNotificationSound()

  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return
  }

  const options = {
    body,
    icon: '/rafid-icon.png',
    badge: '/rafid-icon.png',
    dir: 'rtl',
    lang: 'ar',
    silent: false,
    renotify: true,
    vibrate: [200, 100, 200],
    tag,
    data: { url },
  }

  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null
    if (reg && reg.showNotification) {
      await reg.showNotification(title, options)
      return
    }
  } catch {
    // fallback to window.Notification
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
  } catch {
    // ignore
  }
}

// استدعاء خادم Web Push المجاني لإيصال الإشعار للأجهزة المغلقة والهواتف المقفلة
export async function sendBackgroundPush({
  idToken,
  targetRole,
  targetUserId,
  title,
  body,
  url,
  tag,
}) {
  if (!PUSH_API_URL || !idToken) return

  try {
    await fetch(PUSH_API_URL, {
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
  } catch {
    // عدم تعطيل أي عملية في حال تعذر الوصول لخادم الإشعارات الخلفية
  }
}

export function isBackgroundPushConfigured() {
  return Boolean(PUSH_API_URL)
}
