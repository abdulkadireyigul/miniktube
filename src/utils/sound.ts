/* eslint-disable @typescript-eslint/no-explicit-any */
export type PopVariant = 'tap' | 'next' | 'toggle'

const FREQS: Record<PopVariant, [number, number]> = {
  tap: [320, 560],
  next: [400, 680],
  toggle: [360, 620],
}

let ctx: AudioContext | null = null

export function playPopSound(variant: PopVariant = 'tap'): void {
  try {
    if (typeof window === 'undefined') return
    const Ctor: typeof AudioContext | undefined = (window as any).AudioContext || (window as any).webkitAudioContext
    if (!Ctor) return
    if (!ctx) ctx = new Ctor()
    if (ctx.state === 'suspended') void ctx.resume()
    const t = ctx.currentTime
    const [f0, f1] = FREQS[variant]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f0, t)
    osc.frequency.exponentialRampToValueAtTime(f1, t + 0.05)
    gain.gain.setValueAtTime(0.001, t)
    gain.gain.linearRampToValueAtTime(0.13, t + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(t)
    osc.stop(t + 0.095)
  } catch {
    /* audio is optional */
  }
}
