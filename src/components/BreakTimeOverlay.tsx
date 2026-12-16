import { Moon, Star } from 'lucide-react'
import HoldLockButton from './HoldLockButton'

export default function BreakTimeOverlay({ onRequestUnlock }: { onRequestUnlock: () => void }) {
  return (
    <div className="fixed inset-0 z-40 bg-gradient-to-b from-indigo-950 via-indigo-900 to-slate-900 flex flex-col items-center justify-center text-white px-6 touch-none">
      <Star className="absolute top-[12%] left-[15%] w-6 h-6 text-yellow-200 animate-pulse" />
      <Star className="absolute top-[22%] right-[18%] w-4 h-4 text-yellow-100 animate-pulse" />
      <Star className="absolute bottom-[30%] left-[22%] w-5 h-5 text-yellow-200 animate-pulse" />
      <Star className="absolute bottom-[22%] right-[14%] w-7 h-7 text-yellow-100 animate-pulse" />
      <Moon className="w-32 h-32 text-yellow-200 animate-float" fill="currentColor" />
      <h1 className="text-5xl font-extrabold mt-8">Mola Zamanı</h1>
      <p className="text-xl mt-3 text-indigo-200 text-center">Biraz dinlenme ve oyun vakti!</p>
      <div className="absolute bottom-8 flex flex-col items-center gap-2">
        <HoldLockButton variant="break" onUnlocked={onRequestUnlock} />
        <span className="text-xs text-white/40">Ebeveyn Kilidi (3 sn basılı tut)</span>
      </div>
    </div>
  )
}
