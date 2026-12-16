import { useCallback, useEffect, useRef, useState } from 'react'
import { Hourglass, Maximize2, Minimize2, Moon, Pause, Play, SkipForward } from 'lucide-react'
import type { AppSettings, PlayerPlaybackState, TimerState, VideoErrorMap, VideoItem, WatchHistoryEntry } from './types'
import { DEFAULT_VIDEOS } from './constants/defaultVideos'
import { EMPTY_TIMER, loadHistory, loadSettings, loadTimer, loadVideoErrors, loadVideos, saveHistory, saveSettings, saveTimer, saveVideoErrors, saveVideos } from './utils/storage'
import { decodeVideoList } from './utils/share'
import { playPopSound, type PopVariant } from './utils/sound'
import { classifyYouTubeError } from './utils/youtube'
import YouTubeShieldPlayer, { type YouTubeShieldPlayerHandle } from './components/YouTubeShieldPlayer'
import HoldLockButton from './components/HoldLockButton'
import MathGateModal from './components/MathGateModal'
import BreakTimeOverlay from './components/BreakTimeOverlay'
import ParentPanelModal from './components/ParentPanelModal'
import InstallBanner from './components/InstallBanner'
import { usePwaInstall } from './hooks/usePwaInstall'

type GatePurpose = 'panel' | 'unlock-break' | null

function initVideos(): { videos: VideoItem[]; imported: number } {
  try {
    const param = new URLSearchParams(window.location.search).get('import')
    if (param) {
      const imported = decodeVideoList(param)
      window.history.replaceState({}, '', window.location.pathname)
      if (imported) {
        saveVideos(imported)
        return { videos: imported, imported: imported.length }
      }
    }
  } catch {
    /* ignore */
  }
  return { videos: loadVideos(), imported: 0 }
}

export default function App() {
  const [init] = useState(initVideos)
  const [videos, setVideos] = useState<VideoItem[]>(init.videos)
  const [activeVideoId, setActiveVideoId] = useState<string | null>(init.videos[0]?.id ?? null)
  const [history, setHistory] = useState<WatchHistoryEntry[]>(loadHistory)
  const [timer, setTimer] = useState<TimerState>(loadTimer)
  const [playback, setPlayback] = useState<PlayerPlaybackState>('unstarted')
  const [gate, setGate] = useState<GatePurpose>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [remaining, setRemaining] = useState(0)
  const [settings, setSettings] = useState<AppSettings>(loadSettings)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [progressRatio, setProgressRatio] = useState(0)
  const [videoErrors, setVideoErrors] = useState<VideoErrorMap>(loadVideoErrors)
  const pwaInstall = usePwaInstall()
  const [toast, setToast] = useState<string | null>(
    init.imported ? `Liste başarıyla içe aktarıldı (${init.imported} video)` : null,
  )

  const playerRef = useRef<YouTubeShieldPlayerHandle>(null)
  const appRootRef = useRef<HTMLDivElement>(null)
  const lastLoggedRef = useRef<string | null>(null)
  const errorCountRef = useRef(0)
  const videosRef = useRef(videos)
  videosRef.current = videos
  const activeIdRef = useRef(activeVideoId)
  activeIdRef.current = activeVideoId
  const timerRef = useRef(timer)
  timerRef.current = timer

  const activeVideo = videos.find((v) => v.id === activeVideoId) ?? null

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const updateVideos = (next: VideoItem[]) => {
    setVideos(next)
    saveVideos(next)
    if (!next.some((v) => v.id === activeIdRef.current)) {
      setActiveVideoId(next[0]?.id ?? null)
      playerRef.current?.stop()
    }
  }

  const updateTimer = useCallback((t: TimerState) => {
    setTimer(t)
    saveTimer(t)
  }, [])

  const tapSound = (variant: PopVariant = 'tap') => {
    if (settings.soundEnabled) playPopSound(variant)
  }

  const toggleSound = () => {
    const next = { ...settings, soundEnabled: !settings.soundEnabled }
    setSettings(next)
    saveSettings(next)
    if (next.soundEnabled) playPopSound('toggle')
  }

  const exitFullscreen = useCallback(() => {
    setIsFullscreen(false)
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  }, [])

  const toggleFullscreen = () => {
    tapSound('toggle')
    if (isFullscreen) {
      exitFullscreen()
    } else {
      setIsFullscreen(true)
      try {
        appRootRef.current?.requestFullscreen?.()?.catch(() => {})
      } catch {
        /* CSS fullscreen fallback */
      }
    }
  }

  useEffect(() => {
    const h = () => {
      if (!document.fullscreenElement) setIsFullscreen(false)
    }
    document.addEventListener('fullscreenchange', h)
    return () => document.removeEventListener('fullscreenchange', h)
  }, [])

  const selectVideo = (id: string) => {
    setProgressRatio(0)
    lastLoggedRef.current = null
    errorCountRef.current = 0
    setActiveVideoId(id)
    playerRef.current?.loadAndPlay(id)
  }

  const handleStateChange = (s: PlayerPlaybackState) => {
    setPlayback(s)
    if (s === 'playing') {
      errorCountRef.current = 0
      const id = activeIdRef.current
      if (id) {
        setVideoErrors((prev) => {
          if (!prev[id]) return prev
          const next = { ...prev }
          delete next[id]
          saveVideoErrors(next)
          return next
        })
      }
      if (timerRef.current.isBreakActive) {
        playerRef.current?.pause()
        return
      }
      const v = videosRef.current.find((x) => x.id === id)
      if (v && lastLoggedRef.current !== v.id) {
        lastLoggedRef.current = v.id
        setHistory((h) => {
          const next = [
            { entryId: `${Date.now()}-${v.id}`, videoId: v.id, title: v.title, thumbnail: v.thumbnail, watchedAt: Date.now() },
            ...h,
          ].slice(0, 200)
          saveHistory(next)
          return next
        })
      }
    }
  }

  const advance = (fromId: string | null) => {
    const list = videosRef.current
    if (!list.length) return false
    const idx = list.findIndex((v) => v.id === fromId)
    const next = list[(idx + 1) % list.length]
    selectVideo(next.id)
    return true
  }

  const handleEnded = () => {
    setProgressRatio(0)
    if (timerRef.current.isBreakActive) return
    advance(activeIdRef.current)
  }

  const handleError = (videoId: string, errorCode?: number) => {
    if (typeof errorCode === 'number' && Number.isFinite(errorCode)) {
      const { reason } = classifyYouTubeError(errorCode)
      setVideoErrors((prev) => {
        const next = { ...prev, [videoId]: { code: errorCode, reason, at: Date.now() } }
        saveVideoErrors(next)
        return next
      })
    }
    errorCountRef.current += 1
    if (errorCountRef.current < videosRef.current.length) advance(activeIdRef.current)
    else playerRef.current?.pause()
  }

  // Sleep / break timer
  useEffect(() => {
    const check = () => {
      const t = timerRef.current
      if (t.endTime === null) return
      const left = Math.max(0, Math.ceil((t.endTime - Date.now()) / 1000))
      setRemaining(left)
      if (!t.isBreakActive && Date.now() >= t.endTime) {
        playerRef.current?.pause()
        playerRef.current?.stop()
        setPanelOpen(false)
        exitFullscreen()
        setGate((g) => (g === 'panel' ? null : g))
        updateTimer({ endTime: null, durationMinutes: null, isBreakActive: true })
      }
    }
    check()
    const i = setInterval(check, 1000)
    const vis = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', vis)
    return () => {
      clearInterval(i)
      document.removeEventListener('visibilitychange', vis)
    }
  }, [updateTimer, exitFullscreen, timer.endTime])

  // Portrait lock on first interaction
  useEffect(() => {
    const lock = () => {
      try {
        ;(screen.orientation as any)?.lock?.('portrait')?.catch?.(() => {})
      } catch {
        /* ignore */
      }
    }
    window.addEventListener('pointerdown', lock, { once: true })
    return () => window.removeEventListener('pointerdown', lock)
  }, [])

  const isPlaying = playback === 'playing' || playback === 'buffering'

  // Visual progress polling
  useEffect(() => {
    if (!isPlaying) return
    const i = setInterval(() => {
      const { currentTime, duration } = playerRef.current?.getProgress() ?? { currentTime: 0, duration: 0 }
      setProgressRatio(duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0)
    }, 250)
    return () => clearInterval(i)
  }, [isPlaying])

  const showSleepWarning = timer.endTime !== null && !timer.isBreakActive && remaining > 0 && remaining <= 60

  const TOY_BASE =
    'tactile-spring touch-manipulation select-none h-20 rounded-3xl border-2 border-white/40 flex items-center justify-center text-white active:translate-y-1.5 active:scale-[0.98] disabled:opacity-40'
  const TOY = {
    green: 'bg-[#22C55E] shadow-[0_7px_0_#15803D] active:shadow-[0_2px_0_#15803D]',
    amber: 'bg-[#F59E0B] shadow-[0_7px_0_#B45309] active:shadow-[0_2px_0_#B45309]',
    sky: 'bg-[#38BDF8] shadow-[0_7px_0_#0284C7] active:shadow-[0_2px_0_#0284C7]',
    purple: 'bg-[#A855F7] shadow-[0_7px_0_#7E22CE] active:shadow-[0_2px_0_#7E22CE]',
  }

  return (
    <div
      ref={appRootRef}
      className={
        isFullscreen
          ? 'fullscreen-mode fixed inset-0 z-20 flex flex-col bg-slate-950 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] overflow-hidden'
          : 'h-[100dvh] w-full bg-[#FFF9F0] flex flex-col overflow-hidden'
      }
    >
      <div className="portrait-hint">Lütfen cihazı dik tutun 📱</div>

      <div
        className={
          isFullscreen
            ? 'w-full flex-1 min-h-0 flex flex-col justify-between'
            : 'w-full max-w-2xl lg:max-w-6xl mx-auto flex-1 min-h-0 flex flex-col px-3.5 lg:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] lg:pb-6'
        }
      >
        {/* Aligned header bar: sleep warning / install banner / brand on left, parent lock badge on right */}
        <header className="h-14 shrink-0 flex items-center justify-between gap-3 mb-2 lg:mb-4 relative z-30">
          <div className="flex items-center min-w-0">
            {showSleepWarning ? (
              <div className="pointer-events-none select-none bg-indigo-900/90 border-2 border-amber-300/90 rounded-full px-3.5 py-2 shadow-[0_4px_0_rgba(30,27,75,0.45)] flex items-center gap-2.5 animate-soft-glow">
                <Hourglass className="w-7 h-7 text-[#FDE047] animate-hourglass-wiggle" />
                <Moon className="w-6 h-6 text-yellow-200" fill="currentColor" />
                <div className="w-16 h-3 rounded-full bg-indigo-950/80 overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-yellow-200 transition-[width] duration-1000 ease-linear"
                    style={{ width: `${(remaining / 60) * 100}%` }}
                  />
                </div>
              </div>
            ) : pwaInstall.showBanner && !isFullscreen && !timer.isBreakActive && !panelOpen && gate === null ? (
              <InstallBanner
                canPrompt={pwaInstall.canPrompt}
                isIos={pwaInstall.isIos}
                onInstall={pwaInstall.promptInstall}
                onDismiss={pwaInstall.dismiss}
              />
            ) : !isFullscreen ? (
              <div className="hidden lg:flex items-center gap-2.5 select-none pointer-events-none">
                <img src="./icons/icon.svg" alt="" className="w-10 h-10 rounded-2xl shadow-sm" draggable={false} />
              </div>
            ) : null}
          </div>

          <div className="shrink-0">
            <HoldLockButton onUnlocked={() => setGate('panel')} />
          </div>
        </header>

        {/* Responsive stage: vertical on mobile, 2-column on desktop (lg:) */}
        <div
          className={
            isFullscreen
              ? 'flex-1 min-h-0 flex flex-col justify-between'
              : 'flex-1 min-h-0 flex flex-col lg:flex-none lg:max-h-full lg:my-auto lg:grid lg:grid-cols-[minmax(0,1.55fr)_minmax(340px,1fr)] lg:gap-6 lg:items-stretch'
          }
        >
          {/* Left column: video player + progress bar + tactile controls */}
          <div
            className={
              isFullscreen
                ? 'flex-1 min-h-0 flex flex-col justify-between'
                : 'shrink-0 flex flex-col lg:min-h-0'
            }
          >
            <div className={isFullscreen ? 'flex-1 flex flex-col justify-center min-h-0' : ''}>
              <YouTubeShieldPlayer
                ref={playerRef}
                video={activeVideo}
                isBreakActive={timer.isBreakActive}
                isFullscreen={isFullscreen}
                onPlaybackStateChange={handleStateChange}
                onVideoEnded={handleEnded}
                onVideoError={handleError}
                onPlayerReady={() => timerRef.current.isBreakActive && playerRef.current?.pause()}
              />

              {/* Non-clickable progress bar */}
              <div className="pointer-events-none select-none touch-none mt-4 px-1">
                <div
                  className={`h-4 rounded-full border-2 p-0.5 overflow-hidden shadow-inner ${
                    isFullscreen ? 'bg-slate-800 border-slate-700' : 'bg-[#EFE0CC] border-[#E2CEB5]'
                  }`}
                >
                  <div
                    className="relative h-full rounded-full bg-gradient-to-r from-[#FF6B6B] via-[#FACC15] to-[#22C55E] transition-[width] duration-300 ease-linear"
                    style={{ width: `${progressRatio * 100}%` }}
                  >
                    <div className="absolute inset-x-1 top-0.5 h-[3px] rounded-full bg-white/60" />
                    {progressRatio > 0.02 && (
                      <div className="absolute -right-1 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-[0_0_8px_3px_rgba(255,255,255,0.8)]" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div
              className={`flex gap-3 mt-4 shrink-0 relative z-10 ${
                isFullscreen
                  ? 'pb-2'
                  : 'pb-4 bg-[#FFF9F0] border-b-2 border-[#F0E2CE] lg:pb-[7px] lg:bg-transparent lg:border-b-0'
              }`}
            >
              <button
                type="button"
                disabled={!activeVideo}
                onClick={() => {
                  tapSound('toggle')
                  playerRef.current?.togglePlay()
                }}
                aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
                className={`flex-[2] ${TOY_BASE} ${isPlaying ? TOY.amber : TOY.green}`}
              >
                {isPlaying ? <Pause className="w-14 h-14" fill="currentColor" /> : <Play className="w-14 h-14" fill="currentColor" />}
              </button>
              <button
                type="button"
                disabled={videos.length === 0}
                onClick={() => {
                  tapSound('next')
                  advance(activeVideoId)
                }}
                aria-label="Sonraki Video"
                className={`flex-1 ${TOY_BASE} ${TOY.sky}`}
              >
                <SkipForward className="w-11 h-11" fill="currentColor" />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Tam Ekrandan Çık' : 'Tam Ekran'}
                className={`w-20 sm:w-24 ${TOY_BASE} ${TOY.purple}`}
              >
                {isFullscreen ? <Minimize2 className="w-9 h-9" /> : <Maximize2 className="w-9 h-9" />}
              </button>
            </div>
          </div>

          {/* Right column (desktop) / Bottom (mobile): scrollable thumbnail shelf */}
          <div className={isFullscreen ? 'hidden' : 'flex-1 min-h-0 flex flex-col lg:relative lg:flex-none'}>
            <div className="shelf-scroll flex-1 min-h-0 overflow-y-auto overscroll-none overscroll-y-none touch-pan-y pt-4 pb-8 px-1.5 lg:absolute lg:inset-0 lg:p-4 lg:bg-[#F6E9D7]/75 lg:rounded-3xl lg:border-2 lg:border-[#EAD8C0] lg:shadow-inner">
              {videos.length === 0 ? (
                <div className="text-center text-slate-400 py-10">
                  <p className="text-6xl">🎈</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {videos.map((v) => {
                    const active = v.id === activeVideoId
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          tapSound('tap')
                          selectVideo(v.id)
                        }}
                        className={`relative aspect-video rounded-3xl overflow-hidden tactile-spring touch-manipulation bg-[#F3E8D8] ${
                          active
                            ? 'border-4 border-[#FFE27A] ring-4 ring-[#FF8A5B] shadow-[0_7px_0_#EA580C] scale-[1.02] active:translate-y-1 active:shadow-[0_2px_0_#EA580C]'
                            : 'border-4 border-white shadow-[0_7px_0_#DFCEB7] active:translate-y-1 active:shadow-[0_2px_0_#DFCEB7]'
                        }`}
                      >
                        <img src={v.thumbnail} alt="" draggable={false} className="w-full h-full object-cover" />
                        {active && (
                          <span className="absolute top-2 left-2 flex items-end gap-[3px] h-7 px-2.5 py-1.5 rounded-full bg-[#FF8A5B] border-2 border-white shadow-md">
                            {isPlaying ? (
                              <>
                                <i className="eq-bar" /><i className="eq-bar" /><i className="eq-bar" /><i className="eq-bar" />
                              </>
                            ) : (
                              <>
                                <i className="w-1 h-[40%] rounded-sm bg-white" /><i className="w-1 h-[70%] rounded-sm bg-white" />
                                <i className="w-1 h-[50%] rounded-sm bg-white" /><i className="w-1 h-[30%] rounded-sm bg-white" />
                              </>
                            )}
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[70] bg-slate-800 text-white text-sm px-4 py-2 rounded-full shadow-lg">
          {toast}
        </div>
      )}

      {timer.isBreakActive && <BreakTimeOverlay onRequestUnlock={() => setGate('unlock-break')} />}

      <MathGateModal
        isOpen={gate !== null}
        title={gate === 'unlock-break' ? 'Molayı Bitir' : 'Ebeveyn Doğrulaması'}
        onClose={() => setGate(null)}
        onSuccess={() => {
          const purpose = gate
          setGate(null)
          if (purpose === 'panel') {
            playerRef.current?.pause()
            setPanelOpen(true)
          } else if (purpose === 'unlock-break') {
            updateTimer(EMPTY_TIMER)
          }
        }}
      />

      <ParentPanelModal
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        videos={videos}
        activeVideoId={activeVideoId}
        onAddVideo={(v) => updateVideos([...videosRef.current, v])}
        onRemoveVideo={(id) => {
          updateVideos(videosRef.current.filter((v) => v.id !== id))
          setVideoErrors((prev) => {
            if (!prev[id]) return prev
            const next = { ...prev }
            delete next[id]
            saveVideoErrors(next)
            return next
          })
        }}
        onMoveVideo={(id, dir) => {
          const list = [...videosRef.current]
          const i = list.findIndex((v) => v.id === id)
          const j = i + dir
          if (i < 0 || j < 0 || j >= list.length) return
          ;[list[i], list[j]] = [list[j], list[i]]
          updateVideos(list)
        }}
        onResetDefaults={() => {
          setVideos(DEFAULT_VIDEOS)
          saveVideos(DEFAULT_VIDEOS)
          setActiveVideoId(DEFAULT_VIDEOS[0].id)
          setVideoErrors({})
          saveVideoErrors({})
        }}
        history={history}
        onClearHistory={() => {
          setHistory([])
          saveHistory([])
        }}
        timerState={timer}
        remainingSeconds={remaining}
        onStartTimer={(m) => {
          const t = { endTime: Date.now() + m * 60000, durationMinutes: m, isBreakActive: false }
          setRemaining(m * 60)
          updateTimer(t)
        }}
        onCancelTimer={() => updateTimer(EMPTY_TIMER)}
        soundEnabled={settings.soundEnabled}
        onToggleSound={toggleSound}
        videoErrors={videoErrors}
      />
    </div>
  )
}
