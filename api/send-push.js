// دالة Vercel المجانية لإرسال إشعارات Web Push الحقيقية حتى عند إغلاق التطبيق وقفل الهاتف
import webpush from 'web-push'

const ALLOWED_ORIGINS = [
  'https://rafid-almaya-2026.web.app',
  'https://rafid-almaya-2026.firebaseapp.com',
  'https://rafid-almaya-admin.web.app',
  'https://rafid-almaya-admin.firebaseapp.com',
  'http://localhost:5173',
]

const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID || 'rafid-almaya-2026'
const FIREBASE_API_KEY =
  process.env.FIREBASE_API_KEY || 'AIzaSyBSTH1enxiu_Nd1T5fbcYNV2ukEL4o4WiE'
const PRIMARY_ADMIN_EMAIL = 'admin@almaya.gov.ly'

function setCors(req, res) {
  const origin = req.headers.origin || ''
  if (ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.vercel.app')) {
    res.setHeader('Access-Control-Allow-Origin', origin)
  } else {
    res.setHeader('Access-Control-Allow-Origin', 'https://rafid-almaya-2026.web.app')
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
}

function parseFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null
  if ('stringValue' in val) return val.stringValue
  if ('integerValue' in val) return Number(val.integerValue)
  if ('doubleValue' in val) return Number(val.doubleValue)
  if ('booleanValue' in val) return Boolean(val.booleanValue)
  if ('mapValue' in val) {
    const out = {}
    const fields = val.mapValue?.fields || {}
    for (const [k, v] of Object.entries(fields)) {
      out[k] = parseFirestoreValue(v)
    }
    return out
  }
  if ('arrayValue' in val) {
    return (val.arrayValue?.values || []).map(parseFirestoreValue)
  }
  return null
}

function parseFirestoreDoc(doc) {
  const out = {}
  const fields = doc?.fields || {}
  for (const [k, v] of Object.entries(fields)) {
    out[k] = parseFirestoreValue(v)
  }
  return out
}

async function verifyFirebaseToken(idToken) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  )
  if (!res.ok) return null
  const data = await res.json()
  return data?.users?.[0] || null
}

async function fetchCollectionDocs(collectionName, idToken) {
  const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/(default)/documents/${collectionName}?pageSize=100`
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${idToken}` },
  })
  if (!res.ok) return []
  const data = await res.json()
  return (data.documents || []).map(parseFirestoreDoc)
}

export default async function handler(req, res) {
  setCors(req, res)

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const vapidPublic = process.env.VAPID_PUBLIC_KEY
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY
  if (!vapidPublic || !vapidPrivate) {
    return res.status(500).json({ error: 'VAPID keys are not configured on server' })
  }

  const authHeader = req.headers.authorization || ''
  const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!idToken) {
    return res.status(401).json({ error: 'Missing auth token' })
  }

  const caller = await verifyFirebaseToken(idToken)
  if (!caller) {
    return res.status(401).json({ error: 'Invalid auth token' })
  }

  const { targetRole, targetUserId, title, body, url, tag } = req.body || {}
  if (!title || !body || !targetRole) {
    return res.status(400).json({ error: 'Missing notification payload' })
  }

  let subscriptions = []

  if (targetRole === 'admin') {
    const docs = await fetchCollectionDocs('adminPushSubscriptions', idToken)
    subscriptions = docs.map((d) => d.subscription).filter((s) => s?.endpoint)
  } else if (targetRole === 'graduate') {
    if ((caller.email || '').toLowerCase() !== PRIMARY_ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Only municipality admin can notify graduates' })
    }
    const docs = await fetchCollectionDocs('userPushSubscriptions', idToken)
    subscriptions = docs
      .filter((d) => d.uid === targetUserId)
      .map((d) => d.subscription)
      .filter((s) => s?.endpoint)
  } else {
    return res.status(400).json({ error: 'Invalid targetRole' })
  }

  webpush.setVapidDetails('mailto:admin@almaya.gov.ly', vapidPublic, vapidPrivate)

  const payload = JSON.stringify({
    title,
    body,
    url: url || '/',
    tag: tag || 'rafid-push',
  })

  let sent = 0
  let failed = 0

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(sub, payload)
        sent += 1
      } catch {
        failed += 1
      }
    })
  )

  return res.status(200).json({ ok: true, sent, failed })
}
