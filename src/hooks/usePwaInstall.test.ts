import { describe, expect, it } from 'vitest'
import { isIosDevice } from './usePwaInstall'

describe('isIosDevice', () => {
  it('detects iPhone, iPad, iPod', () => {
    expect(isIosDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)')).toBe(true)
    expect(isIosDevice('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)')).toBe(true)
    expect(isIosDevice('Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)')).toBe(true)
  })

  it('does not flag Android or Desktop Chrome', () => {
    expect(isIosDevice('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/125.0')).toBe(false)
    expect(isIosDevice('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/125.0')).toBe(false)
  })
})
