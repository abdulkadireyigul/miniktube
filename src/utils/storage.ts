import type { AppSettings, VideoErrorMap, TimerState, VideoItem, WatchHistoryEntry } from '../types'
import {
  BROKEN_DEFAULT_IDS,
  DEFAULT_VIDEOS,
  LEGACY_DEFAULT_IDS,
  NILOYA_ADDITIONS_V3,
  REMOVED_DEFAULT_IDS_V2,
  STORAGE_KEYS,
} from '../constants/defaultVideos'

const CLEANED_V2_KEY = 'miniktube_cleaned_v2'
const NILOYA_V3_KEY = 'miniktube_niloya_v3'

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? null : (JSON.parse(raw) as T)
  } catch {
    return null
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore quota / private mode */
  }
}

function markFlags() {
  try {
    localStorage.setItem(CLEANED_V2_KEY, '1')
    localStorage.setItem(NILOYA_V3_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function loadVideos(): VideoItem[] {
  const v = read<VideoItem[]>(STORAGE_KEYS.videos)
  if (!Array.isArray(v)) {
    write(STORAGE_KEYS.videos, DEFAULT_VIDEOS)
    markFlags()
    return DEFAULT_VIDEOS
  }
  if (
    v.length === LEGACY_DEFAULT_IDS.length &&
    v.every((item, idx) => item?.id === LEGACY_DEFAULT_IDS[idx])
  ) {
    write(STORAGE_KEYS.videos, DEFAULT_VIDEOS)
    markFlags()
    return DEFAULT_VIDEOS
  }
  let list = v
  const broken = new Set(BROKEN_DEFAULT_IDS)
  if (list.some((item) => broken.has(item?.id))) {
    const cleaned = list.filter((item) => item?.id && !broken.has(item.id))
    list = cleaned.length > 0 ? cleaned : DEFAULT_VIDEOS
    write(STORAGE_KEYS.videos, list)
  }
  try {
    if (localStorage.getItem(CLEANED_V2_KEY) !== '1') {
      const removed = new Set(REMOVED_DEFAULT_IDS_V2)
      if (list.some((item) => removed.has(item?.id))) {
        const cleaned = list.filter((item) => item?.id && !removed.has(item.id))
        list = cleaned.length > 0 ? cleaned : DEFAULT_VIDEOS
        write(STORAGE_KEYS.videos, list)
      }
      localStorage.setItem(CLEANED_V2_KEY, '1')
    }
    if (localStorage.getItem(NILOYA_V3_KEY) !== '1') {
      const existing = new Set(list.map((item) => item?.id))
      const additions = NILOYA_ADDITIONS_V3.filter((item) => !existing.has(item.id))
      if (additions.length > 0) {
        list = [...additions, ...list]
        write(STORAGE_KEYS.videos, list)
      }
      localStorage.setItem(NILOYA_V3_KEY, '1')
    }
  } catch {
    /* ignore storage unavailable */
  }
  return list
}
export const saveVideos = (v: VideoItem[]) => write(STORAGE_KEYS.videos, v)

export function loadHistory(): WatchHistoryEntry[] {
  const h = read<WatchHistoryEntry[]>(STORAGE_KEYS.history)
  return Array.isArray(h) ? h : []
}
export const saveHistory = (h: WatchHistoryEntry[]) => write(STORAGE_KEYS.history, h.slice(0, 200))

export const EMPTY_TIMER: TimerState = { endTime: null, durationMinutes: null, isBreakActive: false }
export function loadTimer(): TimerState {
  const t = read<TimerState>(STORAGE_KEYS.timer)
  return t && typeof t === 'object' ? { ...EMPTY_TIMER, ...t } : EMPTY_TIMER
}
export const saveTimer = (t: TimerState) => write(STORAGE_KEYS.timer, t)

export const DEFAULT_SETTINGS: AppSettings = { soundEnabled: true }
export function loadSettings(): AppSettings {
  const s = read<AppSettings>(STORAGE_KEYS.settings)
  return s && typeof s === 'object' ? { ...DEFAULT_SETTINGS, ...s } : DEFAULT_SETTINGS
}
export const saveSettings = (s: AppSettings) => write(STORAGE_KEYS.settings, s)

export function loadVideoErrors(): VideoErrorMap {
  const e = read<VideoErrorMap>(STORAGE_KEYS.videoErrors)
  return e && typeof e === 'object' && !Array.isArray(e) ? e : {}
}
export const saveVideoErrors = (e: VideoErrorMap) => write(STORAGE_KEYS.videoErrors, e)
