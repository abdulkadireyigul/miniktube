import { useCallback, useEffect, useState } from 'react'
import { Delete, X } from 'lucide-react'

interface Props {
  isOpen: boolean
  title?: string
  onClose: () => void
  onSuccess: () => void
}

const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min

export default function MathGateModal({ isOpen, title = 'Ebeveyn Doğrulaması', onClose, onSuccess }: Props) {
  const [q, setQ] = useState({ a: 5, b: 4 })
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)

  useEffect(() => {
    if (isOpen) {
      setQ({ a: rnd(4, 12), b: rnd(3, 12) })
      setValue('')
      setError(false)
    }
  }, [isOpen])

  const submit = useCallback(() => {
    if (!value) return
    if (parseInt(value, 10) === q.a + q.b) {
      onSuccess()
    } else {
      setError(true)
      setShakeKey((k) => k + 1)
      setValue('')
      setQ({ a: rnd(4, 12), b: rnd(3, 12) })
    }
  }, [value, q, onSuccess])

  useEffect(() => {
    if (!isOpen) return
    const h = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) setValue((v) => (v.length < 3 ? v + e.key : v))
      else if (e.key === 'Backspace') setValue((v) => v.slice(0, -1))
      else if (e.key === 'Enter') submit()
      else if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [isOpen, submit, onClose])

  if (!isOpen) return null

  const press = (d: string) => { setError(false); setValue((v) => (v.length < 3 ? v + d : v)) }
  const keyCls = 'h-14 rounded-2xl bg-slate-100 text-2xl font-bold text-slate-800 active:bg-slate-200'

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4">
      <div key={shakeKey} className={`relative w-full max-w-xs bg-white rounded-3xl p-5 shadow-2xl ${shakeKey ? 'animate-shake' : ''}`}>
        <button onClick={onClose} aria-label="Kapat" className="absolute top-3 right-3 p-2 text-slate-400"><X /></button>
        <h2 className="text-lg font-bold text-slate-800 text-center">{title}</h2>
        <p className="text-4xl font-extrabold text-center my-3 text-[#FF8A5B]">{q.a} + {q.b} = ?</p>
        <div className="h-12 rounded-2xl border-2 border-slate-200 flex items-center justify-center text-3xl font-bold text-slate-800">
          {value || <span className="text-slate-300">?</span>}
        </div>
        <p className="h-5 text-sm text-red-500 text-center mt-1">{error ? 'Yanlış cevap, tekrar deneyin' : ''}</p>
        <div className="grid grid-cols-3 gap-2 mt-2">
          {['1','2','3','4','5','6','7','8','9'].map((d) => (
            <button key={d} onClick={() => press(d)} className={keyCls}>{d}</button>
          ))}
          <button onClick={() => setValue((v) => v.slice(0, -1))} className={`${keyCls} flex items-center justify-center`} aria-label="Sil"><Delete /></button>
          <button onClick={() => press('0')} className={keyCls}>0</button>
          <button onClick={submit} className="h-14 rounded-2xl bg-green-500 text-white font-bold active:bg-green-600">Onayla</button>
        </div>
      </div>
    </div>
  )
}
