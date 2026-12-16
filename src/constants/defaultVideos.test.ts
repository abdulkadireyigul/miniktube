import { describe, expect, it } from 'vitest'
import { BROKEN_DEFAULT_IDS, DEFAULT_VIDEOS, REMOVED_DEFAULT_IDS_V2 } from './defaultVideos'
import { YOUTUBE_ID_REGEX, getThumbnailUrl } from '../utils/youtube'

describe('DEFAULT_VIDEOS', () => {
  it('contains 28 unique valid working Turkish starter videos', () => {
    expect(DEFAULT_VIDEOS).toHaveLength(28)
    const ids = DEFAULT_VIDEOS.map((v) => v.id)
    expect(new Set(ids).size).toBe(28)
    const excluded = new Set([...BROKEN_DEFAULT_IDS, ...REMOVED_DEFAULT_IDS_V2])
    for (const item of DEFAULT_VIDEOS) {
      expect(excluded.has(item.id)).toBe(false)
      expect(item.id).toMatch(YOUTUBE_ID_REGEX)
      expect(item.title.trim().length).toBeGreaterThan(0)
      expect(item.thumbnail).toBe(getThumbnailUrl(item.id))
    }
  })
})
