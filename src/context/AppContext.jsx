import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
} from '@firebase/auth'
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from '@firebase/firestore'
import { auth, db } from '../services/firebase'
import { MUNICIPALITY_AREAS, UNIVERSITIES } from '../data/mockData'
import {
  getNotificationPermission,
  registerServiceWorker,
  unlockNotificationAudio,
  requestAndSubscribePush,
  getExistingPushSubscription,
  showLocalNotification,
  sendBackgroundPush,
} from '../services/notifications'

const AppContext = createContext(null)

const PRIMARY_ADMIN_EMAIL = 'admin@almaya.gov.ly'
const PHONE_EMAIL_DOMAIN = '@phone.rafid.ly'
const DRAFT_PREFIX = 'rafid_apply_draft_'
const DEVICE_ID_KEY = 'rafid_push_device_id'

const STATUS_LABELS = {
  NEW: 'طلب جديد',
  UNDER_REVIEW: 'قيد المراجعة',
  NEEDS_COMPLETION: 'يحتاج إلى تعديل / استكمال',
  COMPLETED: 'مكتمل المراجعة',
}

function normalizePhoneDigits(phone = '') {
  return String(phone).replace(/[^\d]/g, '')
}

function isInternalPhoneEmail(email = '') {
  return String(email).toLowerCase().endsWith(PHONE_EMAIL_DOMAIN)
}

function toGraduateAuthEmail(identifier = '') {
  const trimmed = String(identifier).trim().toLowerCase()
  if (trimmed.includes('@')) return trimmed
  const digits = normalizePhoneDigits(trimmed)
  return `${digits}${PHONE_EMAIL_DOMAIN}`
}

function getOrCreateDeviceId() {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY)
    if (!id) {
      id = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
      localStorage.setItem(DEVICE_ID_KEY, id)
    }
    return id
  } catch {
    return `dev_${Date.now().toString(36)}`
  }
}

function mapAuthError(error, { isPhoneSignup = false, isGraduateLogin = false } = {}) {
  const code = error?.code || ''
  switch (code) {
    case 'auth/email-already-in-use':
      return isPhoneSignup ? 'رقم الهاتف هذا مسجّل بالفعل.' : 'هذا البريد الإلكتروني مسجّل بالفعل.'
    case 'auth/invalid-email':
      return isPhoneSignup ? 'رقم الهاتف غير صحيح.' : 'صيغة البريد الإلكتروني غير صحيحة.'
    case 'auth/weak-password':
      return 'كلمة المرور ضعيفة، استخدم 6 خانات على الأقل.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return isGraduateLogin
        ? 'رقم الهاتف أو كلمة المرور غير صحيحة.'
        : 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
    case 'auth/too-many-requests':
      return 'محاولات كثيرة متتالية، انتظر قليلاً ثم حاول مجدداً.'
    case 'auth/network-request-failed':
      return 'تعذّر الاتصال بالإنترنت، تحقق من الشبكة وحاول مجدداً.'
    case 'auth/operation-not-allowed':
      return 'لم يتم تفعيل تسجيل الدخول بالبريد الإلكتروني في لوحة Firebase بعد.'
    default:
      return 'حدث خطأ غير متوقع، حاول مرة أخرى.'
  }
}

export function AppProvider({ children }) {
  const [authReady, setAuthReady] = useState(false)
  const [currentUser, setCurrentUser] = useState(null)
  const [currentUserApplication, setCurrentUserApplication] = useState(null)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false)
  const [applications, setApplications] = useState([])
  const [areas, setAreas] = useState(MUNICIPALITY_AREAS)
  const [universities, setUniversities] = useState(UNIVERSITIES)

  // حالة الإشعارات والتنبيهات الفورية
  const [notifications, setNotifications] = useState([])
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0)
  const [activeToast, setActiveToast] = useState(null)
  const [notificationPermission, setNotificationPermission] = useState(() =>
    getNotificationPermission()
  )

  const toastTimerRef = useRef(null)
  const knownAdminAppIdsRef = useRef(null)
  const prevGraduateAppRef = useRef(null)

  const pushLiveNotification = useCallback(({ title, body, url = '/', tag = 'rafid-live' }) => {
    const nowTime = new Date().toTimeString().slice(0, 5)
    const entry = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      body,
      url,
      time: nowTime,
    }

    setNotifications((prev) => [entry, ...prev].slice(0, 25))
    setUnreadNotificationsCount((prev) => prev + 1)
    setActiveToast(entry)

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    toastTimerRef.current = setTimeout(() => {
      setActiveToast(null)
    }, 6500)

    showLocalNotification({ title, body, url, tag })
  }, [])

  const dismissToast = useCallback(() => {
    setActiveToast(null)
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
  }, [])

  const markNotificationsRead = useCallback(() => {
    setUnreadNotificationsCount(0)
  }, [])

  const clearNotifications = useCallback(() => {
    setNotifications([])
    setUnreadNotificationsCount(0)
  }, [])

  // حفظ اشتراك Push الخاص بالجهاز في Firestore
  const savePushSubscriptionToFirestore = useCallback(async (uid, role, subscription) => {
    if (!uid || !subscription?.endpoint) return
    try {
      const deviceId = getOrCreateDeviceId()
      if (role === 'admin') {
        await setDoc(doc(db, 'adminPushSubscriptions', deviceId), {
          uid,
          subscription,
          updatedAtMs: Date.now(),
        })
      } else {
        await setDoc(doc(db, 'userPushSubscriptions', `${uid}_${deviceId}`), {
          uid,
          subscription,
          updatedAtMs: Date.now(),
        })
      }
    } catch {
      // ignore if rules or network fail
    }
  }, [])

  // تفعيل الإشعارات والصوت من زر الجرس
  const enableNotifications = useCallback(async () => {
    const res = await requestAndSubscribePush()
    setNotificationPermission(getNotificationPermission())

    if (res.ok && res.subscription && auth.currentUser) {
      const role = isAdminLoggedIn ? 'admin' : 'graduate'
      await savePushSubscriptionToFirestore(auth.currentUser.uid, role, res.subscription)
    }

    return res
  }, [isAdminLoggedIn, savePushSubscriptionToFirestore])

  // تسجيل Service Worker وفك قفل الصوت مع أول تفاعل للمستخدم
  useEffect(() => {
    registerServiceWorker()
    const unlock = () => unlockNotificationAudio()
    window.addEventListener('pointerdown', unlock, { once: true })
    window.addEventListener('keydown', unlock, { once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [])

  // 1) متابعة قوائم المحلات والجامعات بشكل فوري من Firestore
  useEffect(() => {
    const settingsRef = doc(db, 'settings', 'lists')
    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data()
          if (Array.isArray(data.areas) && data.areas.length > 0) {
            setAreas(data.areas)
          }
          if (Array.isArray(data.universities) && data.universities.length > 0) {
            setUniversities(data.universities)
          }
        }
      },
      () => {
        // الإبقاء على القوائم الافتراضية
      }
    )
    return () => unsub()
  }, [])

  // 2) متابعة حالة تسجيل الدخول الفعلية عبر Firebase Auth
  useEffect(() => {
    let unsubData = null

    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubData) {
        unsubData()
        unsubData = null
      }

      knownAdminAppIdsRef.current = null
      prevGraduateAppRef.current = null

      if (!fbUser) {
        setCurrentUser(null)
        setCurrentUserApplication(null)
        setIsAdminLoggedIn(false)
        setApplications([])
        setNotifications([])
        setUnreadNotificationsCount(0)
        setAuthReady(true)
        return
      }

      try {
        const emailLower = fbUser.email?.toLowerCase() || ''
        let profile = null
        try {
          const userSnap = await getDoc(doc(db, 'users', fbUser.uid))
          profile = userSnap.exists() ? userSnap.data() : null
        } catch {
          profile = null
        }

        const isAdmin = emailLower === PRIMARY_ADMIN_EMAIL || profile?.role === 'admin'

        // مزامنة اشتراك Push بصمت لو كانت صلاحية الإشعارات ممنوحة مسبقاً
        getExistingPushSubscription().then((sub) => {
          if (sub) {
            savePushSubscriptionToFirestore(fbUser.uid, isAdmin ? 'admin' : 'graduate', sub)
          }
        })

        if (isAdmin) {
          setIsAdminLoggedIn(true)
          setCurrentUser(null)
          setCurrentUserApplication(null)

          // متابعة كل طلبات الخريجين لحظياً للإدارة + إطلاق إشعار فوري وصوت عند وصول أي طلب جديد
          unsubData = onSnapshot(
            collection(db, 'applications'),
            (snapshot) => {
              const list = snapshot.docs
                .map((d) => ({
                  ...d.data(),
                  docId: d.id,
                  id: d.data().id || d.id,
                }))
                .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))

              if (knownAdminAppIdsRef.current === null) {
                knownAdminAppIdsRef.current = new Set(list.map((a) => a.docId))
              } else {
                list.forEach((appItem) => {
                  if (!knownAdminAppIdsRef.current.has(appItem.docId)) {
                    knownAdminAppIdsRef.current.add(appItem.docId)
                    pushLiveNotification({
                      title: 'طلب خريج جديد',
                      body: `${appItem.fullName} — ${appItem.department || appItem.area || ''}`,
                      url: `/admin/applications/${appItem.id}`,
                      tag: `new-app-${appItem.docId}`,
                    })
                  }
                })
              }

              setApplications(list)
              setAuthReady(true)
            },
            () => {
              setAuthReady(true)
            }
          )
        } else {
          setIsAdminLoggedIn(false)
          setApplications([])

          const visibleEmail =
            profile?.email !== undefined
              ? profile.email
              : isInternalPhoneEmail(fbUser.email)
              ? ''
              : fbUser.email || ''

          setCurrentUser((prev) => ({
            id: fbUser.uid,
            fullName:
              profile?.fullName ||
              (prev?.id === fbUser.uid ? prev.fullName : '') ||
              fbUser.displayName ||
              '',
            phone: profile?.phone || (prev?.id === fbUser.uid ? prev.phone : '') || '',
            email: visibleEmail || (prev?.id === fbUser.uid ? prev.email : '') || '',
          }))

          // متابعة طلب الخريج الوحيد لحظياً + إطلاق إشعار فوري وصوت عند وصول رد أو تحديث حالة
          unsubData = onSnapshot(
            doc(db, 'applications', fbUser.uid),
            (appSnap) => {
              if (appSnap.exists()) {
                const data = appSnap.data()
                const formatted = {
                  ...data,
                  docId: appSnap.id,
                  id: data.id || appSnap.id,
                }

                const prev = prevGraduateAppRef.current
                if (prev) {
                  const prevRepliesCount = prev.adminReplies?.length || 0
                  const nextRepliesCount = formatted.adminReplies?.length || 0

                  if (nextRepliesCount > prevRepliesCount) {
                    const latestReply = formatted.adminReplies[0]
                    pushLiveNotification({
                      title: 'رد جديد من إدارة بلدية الماية',
                      body: latestReply?.text || 'لديك رد جديد على طلبك في منظومة روافد.',
                      url: '/dashboard',
                      tag: `reply-${latestReply?.id || Date.now()}`,
                    })
                  } else if (formatted.status !== prev.status) {
                    pushLiveNotification({
                      title: 'تحديث حالة طلبك',
                      body: `أصبحت حالة طلبك الآن: ${STATUS_LABELS[formatted.status] || formatted.status}`,
                      url: '/dashboard',
                      tag: `status-${formatted.status}`,
                    })
                  }
                }

                prevGraduateAppRef.current = formatted
                setCurrentUserApplication(formatted)
              } else {
                prevGraduateAppRef.current = null
                setCurrentUserApplication(null)
              }
              setAuthReady(true)
            },
            () => {
              setAuthReady(true)
            }
          )
        }
      } catch {
        setAuthReady(true)
      }
    })

    return () => {
      if (unsubData) unsubData()
      unsubAuth()
    }
  }, [pushLiveNotification, savePushSubscriptionToFirestore])

  // مسودة التقديم المحلية (لحفظ التقدم لو أغلق الهاتف أثناء تعبئة الـ 3 خطوات)
  const loadApplicationDraft = useCallback((userId) => {
    if (!userId) return null
    try {
      const raw = localStorage.getItem(`${DRAFT_PREFIX}${userId}`)
      return raw ? JSON.parse(raw) : null
    } catch {
      return null
    }
  }, [])

  const saveApplicationDraft = useCallback((userId, draftData) => {
    if (!userId) return
    try {
      localStorage.setItem(`${DRAFT_PREFIX}${userId}`, JSON.stringify(draftData))
    } catch {
      // ignore
    }
  }, [])

  const clearApplicationDraft = useCallback((userId) => {
    if (!userId) return
    try {
      localStorage.removeItem(`${DRAFT_PREFIX}${userId}`)
    } catch {
      // ignore
    }
  }, [])

  // إنشاء حساب خريج حقيقي (رقم الهاتف أساسي، والبريد الإلكتروني اختياري تماماً)
  const registerGraduate = async ({ fullName, phone, email = '', password }) => {
    try {
      const cleanName = fullName.trim().replace(/\s+/g, ' ')
      const cleanPhone = phone.trim()
      const phoneDigits = normalizePhoneDigits(cleanPhone)
      const cleanEmail = email.trim().toLowerCase()
      const internalAuthEmail = `${phoneDigits}${PHONE_EMAIL_DOMAIN}`

      const cred = await createUserWithEmailAndPassword(auth, internalAuthEmail, password)
      const uid = cred.user.uid

      const sessionUser = { id: uid, fullName: cleanName, phone: cleanPhone, email: cleanEmail }
      setCurrentUser(sessionUser)

      await Promise.allSettled([
        updateProfile(cred.user, { displayName: cleanName }),
        setDoc(doc(db, 'users', uid), {
          fullName: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          role: 'graduate',
          createdAt: serverTimestamp(),
        }),
      ])

      return { ok: true, user: sessionUser }
    } catch (err) {
      return { ok: false, error: mapAuthError(err, { isPhoneSignup: true }) }
    }
  }

  // تسجيل دخول خريج (يدعم رقم الهاتف + الحسابات السابقة المسجّلة بالبريد الإلكتروني)
  const loginGraduate = async ({ identifier, email, password }) => {
    try {
      const rawInput = (identifier || email || '').trim()
      const authEmail = toGraduateAuthEmail(rawInput)
      const cred = await signInWithEmailAndPassword(auth, authEmail, password)

      let isAdmin = authEmail === PRIMARY_ADMIN_EMAIL
      if (!isAdmin) {
        try {
          const userSnap = await getDoc(doc(db, 'users', cred.user.uid))
          isAdmin = userSnap.exists() && userSnap.data()?.role === 'admin'
        } catch {
          isAdmin = false
        }
      }

      if (isAdmin) {
        await signOut(auth)
        return {
          ok: false,
          error: 'هذا الحساب خاص بالإدارة، يرجى الدخول من بوابة إدارة البلدية.',
        }
      }

      return { ok: true }
    } catch (err) {
      return { ok: false, error: mapAuthError(err, { isGraduateLogin: true }) }
    }
  }

  // استعادة كلمة المرور عبر البريد الإلكتروني
  const resetGraduatePassword = async (email) => {
    try {
      await sendPasswordResetEmail(auth, email.trim().toLowerCase())
      return { ok: true }
    } catch (err) {
      return { ok: false, error: mapAuthError(err) }
    }
  }

  const logoutGraduate = async () => {
    await signOut(auth)
  }

  // تقديم طلب خريج حقيقي في Firestore + إرسال إشعار Push لإدارة البلدية
  const submitApplication = async (formData) => {
    if (!currentUser) {
      return { ok: false, error: 'يجب تسجيل الدخول أولاً.' }
    }
    if (currentUserApplication) {
      return { ok: false, error: 'لديك طلب مسجّل بالفعل في المنظومة.' }
    }

    try {
      const randomCode = Math.floor(1000 + Math.random() * 9000)
      const refCode = `MY-2026-${randomCode}`
      const nowMs = Date.now()
      const today = new Date().toISOString().split('T')[0]

      const payload = {
        id: refCode,
        userId: currentUser.id,
        fullName: formData.fullName,
        phone: formData.phone,
        email: formData.email || '',
        area: formData.area,
        address: formData.address,
        university: formData.university,
        faculty: formData.faculty,
        department: formData.department,
        degree: formData.degree,
        graduationYear: Number(formData.graduationYear),
        gpa: formData.gpa || '',
        files: {
          cv: formData.files?.cv || { name: '', url: '' },
          certificate: formData.files?.certificate || { name: '', url: '' },
          additional: formData.files?.additional || { name: '', url: '' },
        },
        status: 'NEW',
        submissionDate: today,
        createdAtMs: nowMs,
        adminNotes: '',
        adminReplies: [],
      }

      await setDoc(doc(db, 'applications', currentUser.id), payload)
      clearApplicationDraft(currentUser.id)

      // إرسال إشعار Push في الخلفية للإدارة (حتى لو الجهاز/المتصفح مغلق)
      auth.currentUser
        ?.getIdToken()
        .then((idToken) =>
          sendBackgroundPush({
            idToken,
            targetRole: 'admin',
            title: 'طلب خريج جديد في روافد',
            body: `${payload.fullName} — ${payload.department}`,
            url: `/admin/applications/${payload.id}`,
            tag: `new-app-${currentUser.id}`,
          })
        )
        .catch(() => {})

      return { ok: true, application: { ...payload, docId: currentUser.id } }
    } catch {
      return { ok: false, error: 'تعذّر إرسال الطلب، تحقق من الاتصال وحاول مجدداً.' }
    }
  }

  // تحديث بيانات طلب (من المتقدم أو من الإدارة) + إشعار الخريج عند تغيير الحالة
  const updateApplication = async (docId, updates) => {
    const targetApp = applications.find((a) => a.docId === docId || a.id === docId)
    const targetDocId =
      targetApp?.docId ||
      (currentUserApplication &&
        (currentUserApplication.docId === docId || currentUserApplication.id === docId)
        ? currentUserApplication.docId
        : docId)

    await updateDoc(doc(db, 'applications', targetDocId), {
      ...updates,
      updatedAtMs: Date.now(),
    })

    if (isAdminLoggedIn && updates.status && updates.status !== targetApp?.status) {
      auth.currentUser
        ?.getIdToken()
        .then((idToken) =>
          sendBackgroundPush({
            idToken,
            targetRole: 'graduate',
            targetUserId: targetDocId,
            title: 'تحديث حالة طلبك في روافد',
            body: `حالة طلبك الآن: ${STATUS_LABELS[updates.status] || updates.status}`,
            url: '/dashboard',
            tag: `status-${updates.status}`,
          })
        )
        .catch(() => {})
    }
  }

  // إضافة رد جديد من الإدارة إلى سجل الردود + إرسال إشعار Push للخريج
  const addAdminReply = async (docId, text) => {
    const clean = text.trim()
    if (!clean) return
    const targetApp = applications.find((a) => a.docId === docId || a.id === docId)
    const targetDocId = targetApp?.docId || docId

    const now = new Date()
    const newReply = {
      id: `rep-${Date.now()}`,
      text: clean,
      date: now.toISOString().split('T')[0],
      time: now.toTimeString().slice(0, 5),
    }

    const updatedReplies = [newReply, ...(targetApp?.adminReplies || [])]
    await updateDoc(doc(db, 'applications', targetDocId), {
      adminNotes: clean,
      adminReplies: updatedReplies,
      updatedAtMs: Date.now(),
    })

    // إرسال إشعار Push للخريج في الخلفية (حتى لو التطبيق والهاتف مغلق)
    auth.currentUser
      ?.getIdToken()
      .then((idToken) =>
        sendBackgroundPush({
          idToken,
          targetRole: 'graduate',
          targetUserId: targetDocId,
          title: 'رد جديد من إدارة بلدية الماية',
          body: clean,
          url: '/dashboard',
          tag: `reply-${newReply.id}`,
        })
      )
      .catch(() => {})
  }

  // إلغاء وحذف الطلب بالكامل من Firestore
  const deleteApplication = async (docId) => {
    const targetDocId =
      applications.find((a) => a.docId === docId || a.id === docId)?.docId ||
      (currentUserApplication &&
        (currentUserApplication.docId === docId || currentUserApplication.id === docId)
        ? currentUserApplication.docId
        : docId)

    await deleteDoc(doc(db, 'applications', targetDocId))
  }

  // إدارة قوائم المحلات والجامعات في Firestore
  const persistLists = async (nextAreas, nextUniversities) => {
    await setDoc(
      doc(db, 'settings', 'lists'),
      {
        areas: nextAreas,
        universities: nextUniversities,
        updatedAtMs: Date.now(),
      },
      { merge: true }
    )
  }

  const addArea = async (name) => {
    const clean = name.trim()
    if (!clean) return { ok: false, error: 'أدخل اسم المحلة' }
    if (areas.includes(clean)) return { ok: false, error: 'هذه المحلة موجودة بالفعل' }
    const next = [...areas, clean]
    setAreas(next)
    await persistLists(next, universities)
    return { ok: true }
  }

  const updateArea = async (oldName, newName) => {
    const clean = newName.trim()
    if (!clean) return { ok: false, error: 'أدخل اسم المحلة' }
    if (clean !== oldName && areas.includes(clean)) {
      return { ok: false, error: 'هذا الاسم موجود بالفعل' }
    }
    const next = areas.map((a) => (a === oldName ? clean : a))
    setAreas(next)
    await persistLists(next, universities)
    return { ok: true }
  }

  const deleteArea = async (name) => {
    const next = areas.filter((a) => a !== name)
    setAreas(next)
    await persistLists(next, universities)
  }

  const addUniversity = async (name) => {
    const clean = name.trim()
    if (!clean) return { ok: false, error: 'أدخل اسم الجامعة' }
    if (universities.includes(clean)) return { ok: false, error: 'هذه الجامعة موجودة بالفعل' }
    const hasOther = universities.includes('أخرى')
    const withoutOther = universities.filter((u) => u !== 'أخرى')
    const next = hasOther ? [...withoutOther, clean, 'أخرى'] : [...universities, clean]
    setUniversities(next)
    await persistLists(areas, next)
    return { ok: true }
  }

  const updateUniversity = async (oldName, newName) => {
    const clean = newName.trim()
    if (!clean) return { ok: false, error: 'أدخل اسم الجامعة' }
    if (clean !== oldName && universities.includes(clean)) {
      return { ok: false, error: 'هذا الاسم موجود بالفعل' }
    }
    const next = universities.map((u) => (u === oldName ? clean : u))
    setUniversities(next)
    await persistLists(areas, next)
    return { ok: true }
  }

  const deleteUniversity = async (name) => {
    if (name === 'أخرى') return
    const next = universities.filter((u) => u !== name)
    setUniversities(next)
    await persistLists(areas, next)
  }

  // تسجيل دخول إدارة البلدية الحقيقي عبر Firebase Auth
  const loginAdmin = async ({ email, password }) => {
    try {
      const cleanEmail = email.trim().toLowerCase()
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password)
      let isAdmin = cleanEmail === PRIMARY_ADMIN_EMAIL
      if (!isAdmin) {
        try {
          const userSnap = await getDoc(doc(db, 'users', cred.user.uid))
          isAdmin = userSnap.exists() && userSnap.data()?.role === 'admin'
        } catch {
          isAdmin = false
        }
      }

      if (!isAdmin) {
        await signOut(auth)
        return { ok: false, error: 'هذا الحساب لا يملك صلاحية دخول الإدارة.' }
      }

      return { ok: true }
    } catch (err) {
      return { ok: false, error: mapAuthError(err) }
    }
  }

  const logoutAdmin = async () => {
    await signOut(auth)
  }

  return (
    <AppContext.Provider
      value={{
        authReady,
        currentUser,
        currentUserApplication,
        applications,
        areas,
        universities,
        isAdminLoggedIn,
        notifications,
        unreadNotificationsCount,
        activeToast,
        notificationPermission,
        enableNotifications,
        dismissToast,
        markNotificationsRead,
        clearNotifications,
        registerGraduate,
        loginGraduate,
        resetGraduatePassword,
        logoutGraduate,
        submitApplication,
        updateApplication,
        addAdminReply,
        deleteApplication,
        addArea,
        updateArea,
        deleteArea,
        addUniversity,
        updateUniversity,
        deleteUniversity,
        loadApplicationDraft,
        saveApplicationDraft,
        clearApplicationDraft,
        loginAdmin,
        logoutAdmin,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider')
  }
  return ctx
}
