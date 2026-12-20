import { initializeApp } from '@firebase/app'
import { getAuth } from '@firebase/auth'
import { getFirestore } from '@firebase/firestore'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBSTH1enxiu_Nd1T5fbcYNV2ukEL4o4WiE',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'rafid-almaya-2026.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'rafid-almaya-2026',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'rafid-almaya-2026.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '408788055324',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:408788055324:web:8cb6f83b3472104e59b6d9',
}

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
