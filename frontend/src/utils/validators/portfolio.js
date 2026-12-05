import { z } from 'zod'
const safeUrl = z
  .string()
  .trim()
  .url()
  .superRefine((value, context) => {
    if (!/^https?:\/\//i.test(value)) {
      context.addIssue({ code: 'custom', params: { translationKey: 'invalidUrl' } })
    }
  })

const safeEmail = z.string().trim().email().max(254)

export function isSafeHttpUrl(value) {
  if (typeof value !== 'string') return null
  const parsed = safeUrl.safeParse(value)
  if (!parsed.success) return null
  try {
    const url = new URL(parsed.data)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

export function toSafeMailto(value) {
  const parsed = safeEmail.safeParse(value)
  return parsed.success ? `mailto:${parsed.data}` : null
}

export const profileSchema = z.object({
  headline: z.string().trim().max(120),
  bio: z.string().trim().max(3000),
  location: z.string().trim().max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  isPublic: z.boolean(),
  contactFormPublic: z.boolean().default(false),
  avatarDocumentId: z.string().optional(),
})

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  category: z.string().trim().max(60),
  proficiency: z.enum(['beginner', 'intermediate', 'advanced', 'expert']),
  isPublic: z.boolean(),
})

export const projectSchema = z.object({
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().max(280),
  description: z.string().trim().max(10000),
  technologies: z
    .union([z.array(z.string().trim().min(1).max(40)).max(20), z.string()])
    .transform((value) => (Array.isArray(value) ? value : normalizeTechnologies(value))),
  status: z.enum(['in_progress', 'completed']),
  featured: z.boolean(),
  isPublic: z.boolean(),
  url: z.union([z.literal(''), safeUrl]),
  coverDocumentId: z.string().optional(),
})

export const socialLinkSchema = z.object({
  platform: z.enum(['linkedin', 'github', 'website', 'behance', 'dribbble', 'other']),
  url: safeUrl,
  isPublic: z.boolean(),
})

export const certificateSchema = z.object({
  title: z.string().trim().min(2).max(160),
  issuer: z.string().trim().min(2).max(160),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine(
      (value) => {
        const parsed = new Date(`${value}T00:00:00Z`)
        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
      },
      {
        params: { translationKey: 'invalidDate' },
      },
    ),
  credentialUrl: z
    .string()
    .trim()
    .max(2048)
    .refine((value) => !value || Boolean(isSafeHttpUrl(value)), {
      params: { translationKey: 'invalidUrl' },
    }),
  documentId: z.string().optional(),
  isPublic: z.boolean(),
})

function dateValue(value) {
  if (!value) return null
  const date = new Date(`${value}-01T00:00:00.000Z`)
  return Number.isNaN(date.getTime()) ? null : date
}

export const timelineSchema = z
  .object({
    title: z.string().trim().min(2).max(120),
    organization: z.string().trim().min(2).max(120),
    location: z.string().trim().max(120),
    startDate: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    endDate: z
      .string()
      .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
      .or(z.literal('')),
    present: z.boolean(),
    description: z.string().trim().max(3000),
    isPublic: z.boolean(),
  })
  .superRefine((item, context) => {
    if (!item.present && !item.endDate) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        params: { translationKey: 'required' },
      })
    }
    if (item.present && item.endDate) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        params: { translationKey: 'invalidDateRange' },
      })
    }
    const start = dateValue(item.startDate)
    const end = dateValue(item.endDate)
    if (start && end && end < start) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        params: { translationKey: 'invalidDateRange' },
      })
    }
  })

export function normalizeTechnologies(value) {
  return [
    ...new Set(
      value
        .split(',')
        .map((technology) => technology.trim())
        .filter(Boolean),
    ),
  ]
}

export function normalizeVisibility(item) {
  return item?.isPublic === true || item?.visibility === 'public'
}

export function sanitizeDescription(value) {
  return String(value || '')
    .replace(/<\/?(?:script|style|iframe|object|embed|svg|math)[^>]*>/gi, '')
    .replace(/<[^>]*>/g, '')
    .split('')
    .filter((character) => {
      const code = character.charCodeAt(0)
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31))
    })
    .join('')
    .slice(0, 10000)
}
