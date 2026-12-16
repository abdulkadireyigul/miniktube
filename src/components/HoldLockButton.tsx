import { useCallback, useEffect, useRef, useState } from 'react'
import { Lock } from 'lucide-react'

interface Props {
  onUnlocked: () => void
  holdDurationMs?: number
  variant?: 'corner' | 'break'
}

export default function HoldLockButton({ onUnlocked, holdDurationMs = 3000, variant = 'corner' }: Props) {
  const [progress, setProgress] = useState(0)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef(0)
  const unlockedRef = useRef(onUnlocked)
  unlockedRef.current = onUnlocked

  const cancel = useCallback(() => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    setProgress(0)
  }, [])

  useEffect(() => cancel, [cancel])

  const tick = useCallback(() => {
    const p = Math.min(1, (performance.now() - startRef.current) / holdDurationMs)
    setProgress(p)
    if (p >= 1) {
      rafRef.current = null
      navigator.vibrate?.(40)
      setProgress(0)
      unlockedRef.current()
      return
    }
    rafRef.current = requestAnimationFrame(tick)
  }, [holdDurationMs])

  const start = () => {
    if (rafRef.current !== null) return
    startRef.current = performance.now()
    rafRef.current = requestAnimationFrame(tick)
  }

  const R = 22
  const C = 2 * Math.PI * R
  const isBreak = variant === 'break'

  return (
    <button
      type="button"
      aria-label="Ebeveyn kilidi (3 saniye basılı tut)"
      onPointerDown={(e) => { e.preventDefault(); start() }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative touch-none select-none flex items-center justify-center rounded-full w-12 h-12 ${
        isBreak
          ? 'bg-white/15 text-white/80'
          : 'bg-slate-900/85 text-white border-2 border-white/85 shadow-[0_4px_12px_rgba(15,23,42,0.28)] backdrop-blur-md active:scale-95 transition-transform'
      }`}
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48">
        <circle cx="24" cy="24" r={R} fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
        <circle
          cx="24" cy="24" r={R} fill="none" stroke="#FFE27A" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - progress)}
        />
      </svg>
      <Lock className="w-5 h-5" />
    </button>
  )
}
