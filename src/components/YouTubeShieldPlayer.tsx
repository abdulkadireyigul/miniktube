/* eslint-disable @typescript-eslint/no-explicit-any */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import type { PlayerPlaybackState, VideoItem } from '../types'
import { loadYouTubeIframeAPI } from '../utils/youtube'

export interface YouTubeShieldPlayerHandle {
  play: () => void
  pause: () => void
  togglePlay: () => void
  loadAndPlay: (videoId: string) => void
  stop: () => void
  getProgress: () => { currentTime: number; duration: number }
}

interface Props {
  video: VideoItem | null
  isBreakActive: boolean
  onPlaybackStateChange: (state: PlayerPlaybackState) => void
  onVideoEnded: () => void
  onPlayerReady?: () => void
  onVideoError?: (videoId: string, errorCode?: number) => void
  isFullscreen?: boolean
}

const STATE_MAP: Record<number, PlayerPlaybackState> = {
  [-1]: 'unstarted',
  0: 'ended',
  1: 'playing',
  2: 'paused',
  3: 'buffering',
  5: 'cued',
}

const YouTubeShieldPlayer = forwardRef<YouTubeShieldPlayerHandle, Props>(function YouTubeShieldPlayer(
  { video, isBreakActive, onPlaybackStateChange, onVideoEnded, onPlayerReady, onVideoError, isFullscreen = false },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<any>(null)
  const readyRef = useRef(false)
  const pendingRef = useRef<string | null>(null)
  const currentIdRef = useRef<string | null>(video?.id ?? null)
  const [state, setState] = useState<PlayerPlaybackState>('unstarted')
  const [switching, setSwitching] = useState(false)

  const cb = useRef({ onPlaybackStateChange, onVideoEnded, onPlayerReady, onVideoError })
  cb.current = { onPlaybackStateChange, onVideoEnded, onPlayerReady, onVideoError }
  const initialId = useRef(video?.id ?? null)

  useEffect(() => {
    let cancelled = false
    const container = containerRef.current
    if (!container) return
    const mount = document.createElement('div')
    container.appendChild(mount)

    loadYouTubeIframeAPI().then((YT) => {
      if (cancelled) return
      playerRef.current = new YT.Player(mount, {
        host: 'https://www.youtube-nocookie.com',
        videoId: initialId.current ?? undefined,
        width: '100%',
        height: '100%',
        playerVars: {
          controls: 0,
          rel: 0,
          playsinline: 1,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            readyRef.current = true
            if (pendingRef.current) {
              playerRef.current?.loadVideoById(pendingRef.current)
              pendingRef.current = null
            }
            cb.current.onPlayerReady?.()
          },
          onStateChange: (e: any) => {
            const s = STATE_MAP[e.data]
            if (!s) return
            if (s === 'playing') setSwitching(false)
            setState(s)
            cb.current.onPlaybackStateChange(s)
            if (s === 'ended') cb.current.onVideoEnded()
          },
          onError: (e: any) => {
            setSwitching(false)
            if (currentIdRef.current) cb.current.onVideoError?.(currentIdRef.current, Number(e?.data))
          },
        },
      })
    })

    return () => {
      cancelled = true
      readyRef.current = false
      try {
        playerRef.current?.destroy()
      } catch {
        /* ignore */
      }
      playerRef.current = null
      container.innerHTML = ''
    }
  }, [])

  useEffect(() => {
    currentIdRef.current = video?.id ?? null
  }, [video?.id])

  useImperativeHandle(ref, () => ({
    play: () => playerRef.current?.playVideo?.(),
    pause: () => playerRef.current?.pauseVideo?.(),
    togglePlay: () => {
      const p = playerRef.current
      if (!p || !readyRef.current) return
      const s = p.getPlayerState?.()
      if (s === 1 || s === 3) p.pauseVideo()
      else p.playVideo()
    },
    loadAndPlay: (videoId: string) => {
      currentIdRef.current = videoId
      setSwitching(true)
      if (playerRef.current && readyRef.current) playerRef.current.loadVideoById(videoId)
      else pendingRef.current = videoId
    },
    getProgress: () => {
      try {
        const c = Number(playerRef.current?.getCurrentTime?.())
        const d = Number(playerRef.current?.getDuration?.())
        return { currentTime: Number.isFinite(c) ? c : 0, duration: Number.isFinite(d) ? d : 0 }
      } catch {
        return { currentTime: 0, duration: 0 }
      }
    },
    stop: () => {
      try {
        playerRef.current?.stopVideo?.()
      } catch {
        /* ignore */
      }
    },
  }))

  const showCurtain = switching || state !== 'playing' && state !== 'buffering' || isBreakActive

  return (
    <div
      className={`relative w-full aspect-video bg-black overflow-hidden ${
        isFullscreen
          ? 'mx-auto'
          : 'rounded-3xl border-4 border-[#F3E3CE] shadow-[0_8px_0_#E2CEB5]'
      }`}
      style={isFullscreen ? { maxWidth: 'calc((100dvh - 14rem) * 16 / 9)' } : undefined}
    >
      <div ref={containerRef} className="absolute inset-0 pointer-events-none [&_iframe]:w-full [&_iframe]:h-full" />

      {/* Curtain: hides YouTube pause / end-screen suggestions */}
      <div
        className={`absolute inset-0 z-10 bg-black pointer-events-none transition-opacity duration-300 ${
          showCurtain ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {video && (
          <img src={video.thumbnail} alt="" className="w-full h-full object-cover opacity-90" draggable={false} />
        )}
        {switching && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
            <Loader2 className="w-14 h-14 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Transparent shield: swallows all touches */}
      <div
        className="absolute inset-0 z-20 touch-none select-none bg-transparent"
        onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
        onDoubleClick={(e) => { e.preventDefault(); e.stopPropagation() }}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        onPointerDown={(e) => { e.preventDefault(); e.stopPropagation() }}
        onContextMenu={(e) => { e.preventDefault(); e.stopPropagation() }}
      />
    </div>
  )
})

export default YouTubeShieldPlayer

