import { isSafeHttpUrl, normalizeVisibility } from './validators/portfolio.js'
import { isPortfolioPublished } from './publicPortfolio.js'

export function normalizePublicDirectoryProfile(entry) {
  const profile = entry?.profile || entry?.user || entry
  if (!profile || !normalizeVisibility(profile) || !isPortfolioPublished(entry)) return null

  const slug = profile.slug || entry.slug
  if (typeof slug !== 'string' || !slug) return null
  const sourceSkills = profile.skills || entry.skills || []
  const skills = Array.isArray(sourceSkills)
    ? sourceSkills
        .filter(normalizeVisibility)
        .map((skill) => String(skill.name || '').trim())
        .filter(Boolean)
    : []

  return {
    slug,
    name: String(profile.name || profile.fullName || '').trim(),
    headline: String(profile.headline || '').trim(),
    avatarUrl: isSafeHttpUrl(profile.avatarUrl || profile.avatar?.url),
    skills: [...new Set(skills)],
  }
}
