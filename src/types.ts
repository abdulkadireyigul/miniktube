export interface VideoItem {
  id: string
  title: string
  thumbnail: string
  addedAt?: number
}

export interface WatchHistoryEntry {
  entryId: string
  videoId: string
  title: string
  thumbnail: string
  watchedAt: number
}

export interface TimerState {
  endTime: number | null
  durationMinutes: number | null
  isBreakActive: boolean
}

export interface VideoErrorInfo {
  code: number
  reason: string
  at: number
}

export type VideoErrorMap = Record<string, VideoErrorInfo>

export interface AppSettings {
  soundEnabled: boolean
}

export type PlayerPlaybackState =
  | 'unstarted'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'ended'
  | 'cued'
