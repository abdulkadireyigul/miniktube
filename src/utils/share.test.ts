import { describe, expect, it } from 'vitest'
import { decodeVideoList, encodeVideoList } from './share'

const v = (id: string, title: string) => ({ id, title, thumbnail: '' })

describe('share encoding', () => {
  it('round-trips Turkish characters and is URL safe', () => {
    const list = [v('58rrs0TGNlA', 'Kırmızı Balık — ĞÜŞİÖÇ ğüşıöç ???>>>'), v('yCjJyiqpAuU', 'Twinkle')]
    const enc = encodeVideoList(list)
    expect(enc).not.toMatch(/[+/=]/)
    const dec = decodeVideoList(enc)!
    expect(dec.map((x) => x.id)).toEqual(['58rrs0TGNlA', 'yCjJyiqpAuU'])
    expect(dec[0].title).toBe(list[0].title)
    expect(dec[0].thumbnail).toBe('https://img.youtube.com/vi/58rrs0TGNlA/hqdefault.jpg')
  })
  it('returns null for garbage', () => {
    expect(decodeVideoList('!!!not base64!!!')).toBeNull()
    expect(decodeVideoList('')).toBeNull()
  })
  it('filters invalid ids and dedupes', () => {
    const enc = encodeVideoList([v('58rrs0TGNlA', 'a'), v('bad', 'b'), v('58rrs0TGNlA', 'c')])
    expect(decodeVideoList(enc)!.length).toBe(1)
  })
})
