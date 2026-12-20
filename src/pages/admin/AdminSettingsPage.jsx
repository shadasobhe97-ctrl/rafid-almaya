import React, { useState } from 'react'
import { Plus, Pencil, Trash2, Check, X, MapPin, GraduationCap } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import ConfirmModal from '../../components/ui/ConfirmModal'

export default function AdminSettingsPage() {
  const {
    areas,
    universities,
    addArea,
    updateArea,
    deleteArea,
    addUniversity,
    updateUniversity,
    deleteUniversity,
  } = useApp()

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
      {/* إدارة المحلات */}
      <EditableListCard
        title="المحلات"
        icon={MapPin}
        placeholder="اسم المحلة الجديدة..."
        items={areas}
        onAdd={addArea}
        onUpdate={updateArea}
        onDelete={deleteArea}
        deleteMessage="سيتم حذف هذه المحلة من قائمة الاختيار للخريجين الجدد."
      />

      {/* إدارة الجامعات */}
      <EditableListCard
        title="الجامعات"
        icon={GraduationCap}
        placeholder="اسم الجامعة أو المعهد..."
        items={universities}
        protectedItems={['أخرى']}
        onAdd={addUniversity}
        onUpdate={updateUniversity}
        onDelete={deleteUniversity}
        deleteMessage="سيتم حذف هذه الجامعة من قائمة الاختيار للخريجين الجدد."
      />
    </div>
  )
}

function EditableListCard({
  title,
  icon: Icon,
  placeholder,
  items,
  protectedItems = [],
  onAdd,
  onUpdate,
  onDelete,
  deleteMessage,
}) {
  const [newValue, setNewValue] = useState('')
  const [error, setError] = useState('')
  const [editingItem, setEditingItem] = useState(null)
  const [editValue, setEditValue] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)

  const handleAdd = async (e) => {
    e.preventDefault()
    setError('')
    const res = await onAdd(newValue)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setNewValue('')
  }

  const startEdit = (item) => {
    setEditingItem(item)
    setEditValue(item)
    setError('')
  }

  const saveEdit = async () => {
    if (!editingItem) return
    const res = await onUpdate(editingItem, editValue)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setEditingItem(null)
    setEditValue('')
  }

  const confirmDelete = async () => {
    if (pendingDelete) {
      await onDelete(pendingDelete)
      setPendingDelete(null)
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-[#E5EAE2] p-5 sm:p-6 space-y-4">
      {/* العنوان والعدد */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E5EAE2]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#E7EEE4] text-[#173D32] flex items-center justify-center">
            <Icon className="w-4 h-4" />
          </div>
          <h2 className="text-base font-extrabold text-[#173D32]">{title}</h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-[#E7EEE4] text-[#173D32] text-xs font-extrabold">
          {items.length}
        </span>
      </div>

      {/* نموذج إضافة عنصر جديد */}
      <form onSubmit={handleAdd} className="flex items-center gap-2">
        <input
          type="text"
          value={newValue}
          onChange={(e) => {
            setNewValue(e.target.value)
            if (error) setError('')
          }}
          placeholder={placeholder}
          className="flex-1 px-4 py-2.5 rounded-full bg-[#F7F8F3] border border-[#E5EAE2] text-xs sm:text-sm text-[#1D2923] placeholder:text-[#7C8980] focus:bg-white focus:border-[#173D32] focus:outline-none transition-colors"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-4 py-2.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-xs sm:text-sm font-extrabold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة</span>
        </button>
      </form>

      {error && <p className="text-xs text-rose-600 px-1">{error}</p>}

      {/* قائمة العناصر */}
      <div className="divide-y divide-[#E5EAE2] max-h-96 overflow-y-auto">
        {items.map((item) => {
          const isProtected = protectedItems.includes(item)
          const isEditing = editingItem === item

          return (
            <div key={item} className="py-2.5 flex items-center justify-between gap-2">
              {isEditing ? (
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        saveEdit()
                      }
                      if (e.key === 'Escape') setEditingItem(null)
                    }}
                    autoFocus
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[#F7F8F3] border border-[#173D32] text-xs sm:text-sm text-[#1D2923] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={saveEdit}
                    className="p-1.5 rounded-full bg-[#173D32] text-white hover:bg-[#112F26] cursor-pointer"
                    title="حفظ"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingItem(null)}
                    className="p-1.5 rounded-full bg-[#F7F8F3] text-[#7C8980] hover:text-[#173D32] cursor-pointer"
                    title="إلغاء"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <span className="text-xs sm:text-sm font-bold text-[#1D2923] truncate">
                    {item}
                  </span>

                  {!isProtected && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="p-1.5 rounded-full text-[#7C8980] hover:bg-[#E7EEE4] hover:text-[#173D32] transition-colors cursor-pointer"
                        title="تعديل"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(item)}
                        className="p-1.5 rounded-full text-[#7C8980] hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer"
                        title="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )
        })}
      </div>

      {/* تأكيد الحذف */}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title={`حذف «${pendingDelete || ''}»`}
        message={deleteMessage}
        confirmLabel="نعم، حذف"
        cancelLabel="تراجع"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
