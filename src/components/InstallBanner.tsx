import { useState } from 'react'
import { Download, Share, X } from 'lucide-react'

interface Props {
  canPrompt: boolean
  isIos: boolean
  onInstall: () => void
  onDismiss: () => void
}

export default function InstallBanner({ canPrompt, isIos, onInstall, onDismiss }: Props) {
  const [showIosHint, setShowIosHint] = useState(false)

  return (
    <div className="relative inline-flex flex-col items-start max-w-full">
      <div className="inline-flex items-center gap-2 h-12 max-w-full bg-white/95 backdrop-blur-md border-2 border-[#F0E2CE] shadow-[0_4px_12px_rgba(15,23,42,0.12)] rounded-full pl-2.5 pr-1.5">
        <button
          type="button"
          onClick={() => (canPrompt ? onInstall() : setShowIosHint((v) => !v))}
          className="flex items-center gap-2 min-w-0 text-left"
        >
          <span className="w-7 h-7 shrink-0 rounded-full bg-[#FF8A5B] text-white flex items-center justify-center">
            {canPrompt ? <Download className="w-4 h-4" /> : <Share className="w-3.5 h-3.5" />}
          </span>
          <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">
            Uygulamayı Kur
          </span>
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Kurulum önerisini kapat"
          className="w-8 h-8 shrink-0 rounded-full text-slate-400 hover:text-slate-600 flex items-center justify-center"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!canPrompt && isIos && showIosHint && (
        <div className="absolute top-full left-0 mt-2 z-40 w-64 rounded-2xl bg-white/95 backdrop-blur-md border-2 border-[#F0E2CE] shadow-lg p-3 text-xs text-slate-700 leading-relaxed">
          <p className="font-bold text-slate-800 mb-1">Ana Ekrana Ekle (Safari)</p>
          <p>1. Alttaki <strong>Paylaş</strong> simgesine dokunun.</p>
          <p>2. <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.</p>
        </div>
      )}
    </div>
  )
}
