/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useState } from 'react'
import { STORAGE_KEYS } from '../constants/defaultVideos'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function isIosDevice(ua: string): boolean {
  return /iPad|iPhone|iPod/i.test(ua)
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
      (window.navigator as any)?.standalone === true,
  )
}

function readDismissed(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEYS.installDismissed) === '1'
  } catch {
    return false
  }
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone, setIsStandalone] = useState(detectStandalone)
  const [dismissed, setDismissed] = useState(readDismissed)
  const [isIos] = useState(() => {
    if (typeof navigator === 'undefined') return false
    return isIosDevice(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  })

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mq = window.matchMedia?.('(display-mode: standalone)')
    const onMq = () => setIsStandalone(detectStandalone())
    const onInstalled = () => {
      setIsStandalone(true)
      setDeferredPrompt(null)
    }
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }
    mq?.addEventListener?.('change', onMq)
    window.addEventListener('appinstalled', onInstalled)
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => {
      mq?.removeEventListener?.('change', onMq)
      window.removeEventListener('appinstalled', onInstalled)
      window.removeEventListener('beforeinstallprompt', onPrompt)
    }
  }, [])

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice?.outcome === 'accepted') setIsStandalone(true)
    } catch {
      /* ignore user/browser cancel */
    } finally {
      setDeferredPrompt(null)
    }
  }, [deferredPrompt])

  const dismiss = useCallback(() => {
    setDismissed(true)
    try {
      localStorage.setItem(STORAGE_KEYS.installDismissed, '1')
    } catch {
      /* ignore */
    }
  }, [])

  return {
    showBanner: !isStandalone && !dismissed && (deferredPrompt !== null || isIos),
    canPrompt: deferredPrompt !== null,
    isIos,
    promptInstall,
    dismiss,
  }
}
