import React from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Layers } from 'lucide-react'

export default function ComingSoonPage({ title, phase }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center">
      <div className="bg-white rounded-3xl border border-[#E5EAE2] p-8 space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#E7EEE4] text-[#173D32] flex items-center justify-center mx-auto">
          <Layers className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-extrabold text-[#173D32]">{title}</h1>
        <p className="text-sm text-[#7C8980] leading-relaxed">
          هذه الصفحة مخصصة ضمن <strong className="text-[#1D2923]">{phase}</strong> من خطة العمل،
          وسننتقل لبنائها مباشرة بعد اعتمادك للمرحلة الحالية.
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#FFD60A] hover:bg-[#F0C800] text-[#173D32] text-sm font-extrabold transition-colors"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
