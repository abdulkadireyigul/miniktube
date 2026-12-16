import type { VideoItem } from '../types'
import { YOUTUBE_ID_REGEX, getThumbnailUrl } from './youtube'

export function encodeVideoList(videos: VideoItem[]): string {
  const json = JSON.stringify(videos.map((v) => ({ i: v.id, t: v.title })))
  const bytes = new TextEncoder().encode(json)
  let bin = ''
  bytes.forEach((b) => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeVideoList(encoded: string): VideoItem[] | null {
  try {
    let b64 = encoded.trim().replace(/ /g, '+').replace(/-/g, '+').replace(/_/g, '/')
    while (b64.length % 4) b64 += '='
    const bin = atob(b64)
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const data = JSON.parse(new TextDecoder().decode(bytes))
    if (!Array.isArray(data)) return null
    const seen = new Set<string>()
    const out: VideoItem[] = []
    for (const raw of data) {
      const id = raw?.i ?? raw?.id
      const title = raw?.t ?? raw?.title
      if (typeof id !== 'string' || !YOUTUBE_ID_REGEX.test(id) || seen.has(id)) continue
      seen.add(id)
      out.push({
        id,
        title: typeof title === 'string' && title ? title : `YouTube Videosu (${id})`,
        thumbnail: getThumbnailUrl(id),
        addedAt: Date.now(),
      })
    }
    return out.length ? out : null
  } catch {
    return null
  }
}

export function buildShareUrl(videos: VideoItem[]): string {
  return `${window.location.origin}${window.location.pathname}?import=${encodeVideoList(videos)}`
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fall through */
  }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}
