import React, { createContext, useContext, useState, useEffect } from 'react'
import { INITIAL_APPLICANTS } from '../data/mockData'

const AppContext = createContext(null)

const STORAGE_KEYS = {
  USERS: 'rafid_users_v2',
  CURRENT_USER: 'rafid_current_user_v2',
  APPLICATIONS: 'rafid_applications_v2',
  ADMIN_AUTH: 'rafid_admin_auth_v2',
  DRAFT_PREFIX: 'rafid_apply_draft_',
}

// حسابات خريجين تجريبية جاهزة لتجربة تسجيل الدخول
const INITIAL_USERS = [
  {
    id: 'usr-101',
    fullName: 'أسامة عبد السلام الطرابلسي',
    phone: '091-2345678',
    email: 'osama.tr@example.com',
    password: '123456',
  },
  {
    id: 'usr-105',
    fullName: 'عبد الرؤوف عمر عيسى',
    phone: '092-4411998',
    email: 'raouf.issa@example.com',
    password: '123456',
  },
]

function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function AppProvider({ children }) {
  const [users, setUsers] = useState(() => loadFromStorage(STORAGE_KEYS.USERS, INITIAL_USERS))
  const [currentUser, setCurrentUser] = useState(() =>
    loadFromStorage(STORAGE_KEYS.CURRENT_USER, null)
  )
  const [applications, setApplications] = useState(() =>
    loadFromStorage(STORAGE_KEYS.APPLICATIONS, INITIAL_APPLICANTS)
  )
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() =>
    loadFromStorage(STORAGE_KEYS.ADMIN_AUTH, false)
  )

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
  }, [users])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(currentUser))
  }, [currentUser])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(applications))
  }, [applications])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ADMIN_AUTH, JSON.stringify(isAdminLoggedIn))
  }, [isAdminLoggedIn])

  // إدارة مسودة التقديم (لحفظ الجلسة وإكمال الخريج من حيث توقف)
  const getDraftKey = (userId) => `${STORAGE_KEYS.DRAFT_PREFIX}${userId}`

  const loadApplicationDraft = (userId) => {
    if (!userId) return null
    return loadFromStorage(getDraftKey(userId), null)
  }

  const saveApplicationDraft = (userId, draftData) => {
    if (!userId) return
    try {
      localStorage.setItem(getDraftKey(userId), JSON.stringify(draftData))
    } catch {
      // تجاهل أخطاء مساحة التخزين إن وجدت
    }
  }

  const clearApplicationDraft = (userId) => {
    if (!userId) return
    try {
      localStorage.removeItem(getDraftKey(userId))
    } catch {
      // تجاهل
    }
  }

  // إنشاء حساب خريج جديد
  const registerGraduate = ({ fullName, phone, email, password }) => {
    const normalizedEmail = email.trim().toLowerCase()
    const normalizedPhone = phone.trim()

    const exists = users.some(
      (u) => u.email.toLowerCase() === normalizedEmail || u.phone === normalizedPhone
    )
    if (exists) {
      return {
        ok: false,
        error: 'يوجد حساب مسجل مسبقاً بهذا البريد الإلكتروني أو رقم الهاتف.',
      }
    }

    const newUser = {
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      phone: normalizedPhone,
      email: normalizedEmail,
      password,
    }

    setUsers((prev) => [...prev, newUser])
    setCurrentUser({
      id: newUser.id,
      fullName: newUser.fullName,
      phone: newUser.phone,
      email: newUser.email,
    })

    return { ok: true, user: newUser }
  }

  // تسجيل دخول خريج
  const loginGraduate = ({ identifier, password }) => {
    const cleanId = identifier.trim().toLowerCase()
    const found = users.find(
      (u) =>
        (u.email.toLowerCase() === cleanId || u.phone === identifier.trim()) &&
        u.password === password
    )

    if (!found) {
      return {
        ok: false,
        error: 'بيانات الدخول غير صحيحة. تأكد من البريد الإلكتروني أو رقم الهاتف وكلمة المرور.',
      }
    }

    const sessionUser = {
      id: found.id,
      fullName: found.fullName,
      phone: found.phone,
      email: found.email,
    }
    setCurrentUser(sessionUser)
    return { ok: true, user: sessionUser }
  }

  const logoutGraduate = () => {
    setCurrentUser(null)
  }

  // جلب الطلب الوحيد الخاص بالمستخدم الحالي
  const currentUserApplication = currentUser
    ? applications.find(
        (app) =>
          app.userId === currentUser.id ||
          app.email.toLowerCase() === currentUser.email.toLowerCase()
      ) || null
    : null

  // تقديم طلب تسجيل خريج (يمنع التكرار لنفس الشخص ويمسح المسودة تلقائياً)
  const submitApplication = (formData) => {
    if (!currentUser) {
      return { ok: false, error: 'يجب تسجيل الدخول أولاً قبل تقديم الطلب.' }
    }

    if (currentUserApplication) {
      return {
        ok: false,
        error: 'لديك طلب مسجل بالفعل في المنظومة. لا يمكن تقديم أكثر من طلب لنفس الخريج.',
      }
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000)
    const newApplication = {
      id: `MY-2026-${randomCode}`,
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
        cv: formData.files?.cv || '',
        certificate: formData.files?.certificate || '',
        additional: formData.files?.additional || '',
      },
      status: 'NEW',
      submissionDate: new Date().toISOString().split('T')[0],
      adminNotes: '',
    }

    setApplications((prev) => [newApplication, ...prev])
    clearApplicationDraft(currentUser.id)
    return { ok: true, application: newApplication }
  }

  // تحديث بيانات طلب (من المتقدم أو من الإدارة)
  const updateApplication = (id, updates) => {
    setApplications((prev) =>
      prev.map((app) => (app.id === id ? { ...app, ...updates } : app))
    )
  }

  // إلغاء وحذف الطلب بالكامل (يُحذف من المتقدم ومن لوحة الإدارة)
  const deleteApplication = (id) => {
    setApplications((prev) => prev.filter((app) => app.id !== id))
  }

  // دخول وخروج إدارة البلدية
  const loginAdmin = ({ username, password }) => {
    if (username.trim() === 'admin' && password === 'admin123') {
      setIsAdminLoggedIn(true)
      return { ok: true }
    }
    return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' }
  }

  const logoutAdmin = () => {
    setIsAdminLoggedIn(false)
  }

  return (
    <AppContext.Provider
      value={{
        currentUser,
        currentUserApplication,
        applications,
        isAdminLoggedIn,
        registerGraduate,
        loginGraduate,
        logoutGraduate,
        submitApplication,
        updateApplication,
        deleteApplication,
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
