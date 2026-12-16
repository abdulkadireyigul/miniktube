export const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/

export function extractYouTubeId(input: string): string | null {
  let s = (input || '').trim()
  if (!s) return null
  if (YOUTUBE_ID_REGEX.test(s)) return s
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s
  let url: URL
  try {
    url = new URL(s)
  } catch {
    return null
  }
  const host = url.hostname.toLowerCase().replace(/^www\./, '')
  let id: string | null = null
  const parts = url.pathname.split('/').filter(Boolean)
  if (host === 'youtu.be') {
    id = parts[0] ?? null
  } else if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
    id = url.searchParams.get('v')
    if (!id && parts.length >= 2 && ['shorts', 'embed', 'live', 'v'].includes(parts[0])) {
      id = parts[1]
    }
  }
  return id && YOUTUBE_ID_REGEX.test(id) ? id : null
}

export function getThumbnailUrl(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
}

export async function fetchVideoMetadata(
  videoId: string,
): Promise<{ title: string; authorName?: string; oembedOk: boolean; oembedStatus?: number }> {
  const fallback = { title: `YouTube Videosu (${videoId})`, oembedOk: false }
  try {
    const target = encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)
    const res = await fetch(`https://www.youtube.com/oembed?url=${target}&format=json`)
    if (!res.ok) return { ...fallback, oembedStatus: res.status }
    const data = await res.json()
    if (data && typeof data.title === 'string' && data.title) {
      return { title: data.title, authorName: data.author_name, oembedOk: true, oembedStatus: res.status }
    }
    return { ...fallback, oembedStatus: res.status }
  } catch {
    return fallback
  }
}

export function classifyYouTubeError(errorCode: number): { status: 'blocked' | 'unavailable'; reason: string } {
  if (errorCode === 101 || errorCode === 150) {
    return {
      status: 'blocked',
      reason: 'Bu video hak sahibi tarafından başka sitelerde oynatılmaya kapatılmış.',
    }
  }
  if (errorCode === 100) return { status: 'unavailable', reason: 'Video bulunamadı veya gizli.' }
  if (errorCode === 2) return { status: 'unavailable', reason: 'Geçersiz video bağlantısı.' }
  if (errorCode === 5) return { status: 'unavailable', reason: 'Video bu tarayıcıda oynatılamıyor.' }
  return { status: 'unavailable', reason: 'Video oynatılamıyor.' }
}

export type EmbedProbeResult =
  | { status: 'playable' }
  | { status: 'blocked'; errorCode: number; reason: string }
  | { status: 'unavailable'; errorCode: number; reason: string }
  | { status: 'timeout'; reason: string }

/* eslint-disable @typescript-eslint/no-explicit-any */
let apiPromise: Promise<any> | null = null

export function loadYouTubeIframeAPI(): Promise<any> {
  const w = window as any
  if (w.YT && w.YT.Player) return Promise.resolve(w.YT)
  if (apiPromise) return apiPromise
  apiPromise = new Promise((resolve) => {
    const prev = w.onYouTubeIframeAPIReady
    w.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') prev()
      resolve(w.YT)
    }
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const tag = document.createElement('script')
      tag.src = 'https://www.youtube.com/iframe_api'
      document.head.appendChild(tag)
    }
  })
  return apiPromise
}

export async function probeVideoEmbeddable(videoId: string, timeoutMs = 6500): Promise<EmbedProbeResult> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { status: 'timeout', reason: 'Doğrulama bu ortamda yapılamadı.' }
  }
  return new Promise<EmbedProbeResult>((resolve) => {
    let settled = false
    let player: any = null
    const wrapper = document.createElement('div')
    wrapper.setAttribute('aria-hidden', 'true')
    wrapper.style.cssText =
      'position:fixed;left:-9999px;top:-9999px;width:200px;height:112px;opacity:0;pointer-events:none;overflow:hidden;'
    const mount = document.createElement('div')
    wrapper.appendChild(mount)
    document.body.appendChild(wrapper)

    const timer = window.setTimeout(() => {
      finish({ status: 'timeout', reason: 'Oynatılabilirlik zaman aşımı nedeniyle doğrulanamadı.' })
    }, timeoutMs)

    const finish = (result: EmbedProbeResult) => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      try {
        player?.stopVideo?.()
      } catch {
        /* ignore */
      }
      try {
        player?.destroy?.()
      } catch {
        /* ignore */
      }
      wrapper.remove()
      resolve(result)
    }

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (settled) return
        player = new YT.Player(mount, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          width: '200',
          height: '112',
          playerVars: {
            autoplay: 1,
            mute: 1,
            controls: 0,
            rel: 0,
            playsinline: 1,
            disablekb: 1,
            fs: 0,
            iv_load_policy: 3,
            origin: window.location.origin,
          },
          events: {
            onReady: (e: any) => {
              if (settled) return
              try {
                e.target?.mute?.()
                e.target?.playVideo?.()
              } catch {
                /* ignore */
              }
            },
            onStateChange: (e: any) => {
              if (e?.data === 1) finish({ status: 'playable' })
            },
            onError: (e: any) => {
              const code = Number(e?.data)
              const classified = classifyYouTubeError(code)
              finish({ ...classified, errorCode: Number.isFinite(code) ? code : -1 })
            },
          },
        })
      })
      .catch(() => {
        finish({ status: 'timeout', reason: 'Oynatılabilirlik zaman aşımı nedeniyle doğrulanamadı.' })
      })
  })
}
