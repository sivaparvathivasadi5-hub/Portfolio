import { describe, expect, it } from 'vitest'
import { getContactCooldownSeconds, setContactCooldown } from './publicContact.js'

describe('public contact client rate limit', () => {
  it('starts, extends, and expires a per-portfolio cooldown', () => {
    expect(setContactCooldown('contact-limit-test', 60_000, 1_000)).toBe(60)
    expect(getContactCooldownSeconds('contact-limit-test', 31_000)).toBe(30)
    expect(setContactCooldown('contact-limit-test', 90_000, 31_000)).toBe(90)
    expect(getContactCooldownSeconds('contact-limit-test', 121_000)).toBe(0)
  })
})
