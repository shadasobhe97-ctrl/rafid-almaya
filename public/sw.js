// Service Worker لمنظومة روافد — يستقبل إشعارات الخلفية حتى عند إغلاق المتصفح وقفل الهاتف

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim())
})

// استقبال إشعار Push في الخلفية (التطبيق مغلق أو الشاشة مقفلة)
self.addEventListener('push', (event) => {
  let payload = {
    title: 'منظومة روافد — بلدية الماية',
    body: 'لديك إشعار جديد في المنظومة',
    url: '/',
    tag: 'rafid-notification',
  }

  try {
    if (event.data) {
      const parsed = event.data.json()
      payload = { ...payload, ...parsed }
    }
  } catch {
    if (event.data) {
      payload.body = event.data.text()
    }
  }

  const options = {
    body: payload.body,
    icon: '/rafid-icon.png',
    badge: '/rafid-icon.png',
    dir: 'rtl',
    lang: 'ar',
    silent: false,
    renotify: true,
    vibrate: [220, 100, 220],
    tag: payload.tag || 'rafid-notification',
    data: { url: payload.url || '/' },
  }

  event.waitUntil(self.registration.showNotification(payload.title, options))
})

// عند النقر على الإشعار: فتح الصفحة المعنية مباشرة
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const targetPath = event.notification.data?.url || '/'
  const targetUrl = new URL(targetPath, self.location.origin).href

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl).catch(() => {})
          return client.focus()
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl)
      }
      return undefined
    })
  )
})
