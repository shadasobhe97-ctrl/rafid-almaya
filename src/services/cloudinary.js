// خدمة رفع الملفات (السيرة الذاتية، شهادة التخرج، المستندات) عبر Cloudinary مجاناً بدون بطاقة

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || ''
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ''

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 ميجابايت كحد أقصى لكل ملف
const ALLOWED_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'webp', 'doc', 'docx']

export function isCloudinaryConfigured() {
  return Boolean(CLOUD_NAME && UPLOAD_PRESET)
}

export async function uploadDocumentFile(file) {
  if (!file) {
    throw new Error('لم يتم اختيار أي ملف')
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('حجم الملف يتجاوز الحد المسموح (5 ميجابايت)')
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || ''
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    throw new Error('صيغة الملف غير مدعومة (المسموح: PDF أو صور أو Word)')
  }

  if (!isCloudinaryConfigured()) {
    throw new Error('لم يتم ضبط إعدادات Cloudinary لرفع الملفات بعد')
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', 'rafid-almaya-graduates')

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  )

  if (!response.ok) {
    let msg = 'تعذّر رفع الملف، حاول مرة أخرى'
    try {
      const errData = await response.json()
      if (errData?.error?.message) msg = errData.error.message
    } catch {
      // ignore
    }
    throw new Error(msg)
  }

  const data = await response.json()
  return {
    name: file.name,
    url: data.secure_url,
  }
}

// مساعد موحّد لقراءة اسم ورابط الملف (يدعم الصيغة الجديدة {name, url} والقديمة كنص فقط)
export function getFileMeta(fileEntry) {
  if (!fileEntry) return { name: '', url: '' }
  if (typeof fileEntry === 'string') return { name: fileEntry, url: '' }
  return {
    name: fileEntry.name || '',
    url: fileEntry.url || '',
  }
}
