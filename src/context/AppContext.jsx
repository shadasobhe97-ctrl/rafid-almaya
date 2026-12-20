import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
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

const AppContext = createContext(null)

const PRIMARY_ADMIN_EMAIL = 'admin@almaya.gov.ly'
const DRAFT_PREFIX = 'rafid_apply_draft_'

function mapAuthError(error) {
  const code = error?.code || ''
  switch (code) {
    case 'auth/email-already-in-use':
      return 'هذا البريد الإلكتروني مسجّل بالفعل.'
    case 'auth/invalid-email':
      return 'صيغة البريد الإلكتروني غير صحيحة.'
    case 'auth/weak-password':
      return 'كلمة المرور ضعيفة، استخدم 6 خانات على الأقل.'
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'البريد الإلكتروني أو كلمة المرور غير صحيحة.'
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
        // الإبقاء على القوائم الافتراضية في حال عدم توفر الاتصال أو عدم إنشاء المستند بعد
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

      if (!fbUser) {
        setCurrentUser(null)
        setCurrentUserApplication(null)
        setIsAdminLoggedIn(false)
        setApplications([])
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

        if (isAdmin) {
          setIsAdminLoggedIn(true)
          setCurrentUser(null)
          setCurrentUserApplication(null)

          // متابعة كل طلبات الخريجين لحظياً للإدارة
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
          setCurrentUser((prev) => ({
            id: fbUser.uid,
            fullName:
              profile?.fullName ||
              (prev?.id === fbUser.uid ? prev.fullName : '') ||
              fbUser.displayName ||
              '',
            phone: profile?.phone || (prev?.id === fbUser.uid ? prev.phone : '') || '',
            email: profile?.email || fbUser.email || '',
          }))

          // متابعة طلب الخريج الوحيد لحظياً (تحديثات وردود الإدارة تظهر فوراً!)
          unsubData = onSnapshot(
            doc(db, 'applications', fbUser.uid),
            (appSnap) => {
              if (appSnap.exists()) {
                const data = appSnap.data()
                setCurrentUserApplication({
                  ...data,
                  docId: appSnap.id,
                  id: data.id || appSnap.id,
                })
              } else {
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
  }, [])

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

  // إنشاء حساب خريج حقيقي في Firebase Auth + Firestore
  const registerGraduate = async ({ fullName, phone, email, password }) => {
    try {
      const cleanEmail = email.trim().toLowerCase()
      const cleanName = fullName.trim().replace(/\s+/g, ' ')
      const cleanPhone = phone.trim()

      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password)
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
      return { ok: false, error: mapAuthError(err) }
    }
  }

  // تسجيل دخول خريج حقيقي
  const loginGraduate = async ({ email, password }) => {
    try {
      const cleanEmail = email.trim().toLowerCase()
      const cred = await signInWithEmailAndPassword(auth, cleanEmail, password)

      // منع حساب الإدارة من الدخول عبر بوابة الخريجين
      let isAdmin = cleanEmail === PRIMARY_ADMIN_EMAIL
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
      return { ok: false, error: mapAuthError(err) }
    }
  }

  // استعادة كلمة المرور الحقيقية عبر الإيميل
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

  // تقديم طلب خريج حقيقي في Firestore (معرّف المستند = uid لمنع التكرار نهائياً)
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
        email: formData.email,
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
      return { ok: true, application: { ...payload, docId: currentUser.id } }
    } catch (err) {
      return { ok: false, error: 'تعذّر إرسال الطلب، تحقق من الاتصال وحاول مجدداً.' }
    }
  }

  // تحديث بيانات طلب (من المتقدم أو من الإدارة)
  const updateApplication = async (docId, updates) => {
    const targetDocId =
      applications.find((a) => a.docId === docId || a.id === docId)?.docId ||
      (currentUserApplication &&
      (currentUserApplication.docId === docId || currentUserApplication.id === docId)
        ? currentUserApplication.docId
        : docId)

    await updateDoc(doc(db, 'applications', targetDocId), {
      ...updates,
      updatedAtMs: Date.now(),
    })
  }

  // إضافة رد جديد من الإدارة إلى سجل الردود في Firestore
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
