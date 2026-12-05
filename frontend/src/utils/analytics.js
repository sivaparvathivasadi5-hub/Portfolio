export function normalizeReferrerSource(source, fallback) {
  if (typeof source !== 'string' || source.trim() === '') return fallback
  const value = source.trim()
  try {
    const url = new URL(value)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.hostname
  } catch {
    // Non-URL API categories are handled below.
  }
  return /^[a-z0-9][a-z0-9 ._-]{0,59}$/i.test(value) ? value : fallback
}
