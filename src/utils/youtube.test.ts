import { describe, expect, it } from 'vitest'
import { classifyYouTubeError, extractYouTubeId, probeVideoEmbeddable } from './youtube'

const ID = 'dQw4w9WgXcQ'
describe('extractYouTubeId', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`],
    [`https://www.youtube.com/watch?v=${ID}&t=10&si=xyz`],
    [`https://youtu.be/${ID}?si=abc`],
    [`https://www.youtube.com/shorts/${ID}`],
    [`https://www.youtube.com/embed/${ID}`],
    [`https://m.youtube.com/watch?v=${ID}`],
    [`youtube.com/watch?v=${ID}`],
    [`youtu.be/${ID}`],
    [ID],
    [`  ${ID}  `],
  ])('extracts from %s', (input) => expect(extractYouTubeId(input)).toBe(ID))

  it.each([[''], ['hello'], ['https://example.com/watch?v=' + ID], ['https://www.youtube.com/watch?v=short']])(
    'rejects %s',
    (input) => expect(extractYouTubeId(input)).toBeNull(),
  )
})

describe('embed verification helpers', () => {
  it('classifies YouTube embed error codes', () => {
    expect(classifyYouTubeError(101).status).toBe('blocked')
    expect(classifyYouTubeError(150).status).toBe('blocked')
    expect(classifyYouTubeError(100).status).toBe('unavailable')
    expect(classifyYouTubeError(2).status).toBe('unavailable')
    expect(classifyYouTubeError(5).status).toBe('unavailable')
    expect(classifyYouTubeError(999).status).toBe('unavailable')
  })

  it('probeVideoEmbeddable safely returns timeout outside browser DOM', async () => {
    const res = await probeVideoEmbeddable(ID)
    expect(res.status).toBe('timeout')
  })
})
