const contactAttempts = new Map()

export const CONTACT_COOLDOWN_MS = 60_000

export function getContactCooldownSeconds(slug, now = Date.now()) {
  const until = contactAttempts.get(slug) || 0
  const remaining = Math.ceil((until - now) / 1000)
  if (remaining <= 0) contactAttempts.delete(slug)
  return Math.max(remaining, 0)
}

export function setContactCooldown(slug, durationMs = CONTACT_COOLDOWN_MS, now = Date.now()) {
  if (!slug) return 0
  const safeDuration = Number.isFinite(durationMs) ? Math.max(durationMs, 0) : CONTACT_COOLDOWN_MS
  const until = Math.max(contactAttempts.get(slug) || 0, now + safeDuration)
  contactAttempts.set(slug, until)
  return Math.ceil((until - now) / 1000)
}
