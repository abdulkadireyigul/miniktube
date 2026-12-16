import { describe, expect, it } from 'vitest'
import { playPopSound } from './sound'
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from './storage'

describe('sound & settings', () => {
  it('playPopSound is a safe no-op without browser APIs', () => {
    expect(() => playPopSound()).not.toThrow()
    expect(() => playPopSound('next')).not.toThrow()
  })
  it('settings fall back to defaults when storage is unavailable', () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS)
    expect(() => saveSettings({ soundEnabled: false })).not.toThrow()
  })
})
