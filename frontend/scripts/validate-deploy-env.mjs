import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

function fail(message) {
  console.error(`Vercel release configuration error: ${message}`)
  process.exit(1)
}

if (!['preview', 'production'].includes(process.env.VERCEL_ENV)) {
  fail('VERCEL_ENV must be preview or production.')
}

const apiBase = process.env.VITE_API_BASE_URL
if (!apiBase) fail('Set VITE_API_BASE_URL in the Vercel environment.')

let apiUrl
try {
  apiUrl = new URL(apiBase)
} catch {
  fail('VITE_API_BASE_URL must be an absolute HTTPS URL.')
}
if (
  apiUrl.protocol !== 'https:' ||
  !apiUrl.hostname ||
  apiUrl.username ||
  apiUrl.password ||
  apiUrl.search ||
  apiUrl.hash ||
  apiUrl.hostname.endsWith('.invalid')
) {
  fail('VITE_API_BASE_URL must be a real HTTPS API URL without credentials or query values.')
}

const configPath = fileURLToPath(new URL('../vercel.json', import.meta.url))
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'))
const csp = config.headers
  .flatMap((rule) => rule.headers)
  .find((header) => header.key.toLowerCase() === 'content-security-policy')?.value
if (!csp) fail('vercel.json must define Content-Security-Policy.')

const connectSources = csp
  .split(';')
  .map((directive) => directive.trim())
  .find((directive) => directive.startsWith('connect-src '))
  ?.split(/\s+/)
  .slice(1)
if (!connectSources) fail('CSP must define connect-src.')

function sourceAllowsOrigin(source, origin) {
  if (source === origin) return true
  if (!source.includes('*')) return false
  const wildcard = source.match(/^(https?:\/\/)\*\.(.+)$/)
  if (!wildcard) return false
  const target = new URL(origin)
  return `${target.protocol}//` === wildcard[1] && target.hostname.endsWith(`.${wildcard[2]}`)
}

const deploymentHost = process.env.VERCEL_URL
const sameOriginAllowed =
  connectSources.includes("'self'") &&
  deploymentHost &&
  new URL(`https://${deploymentHost}`).origin === apiUrl.origin

if (!sameOriginAllowed && !connectSources.includes(apiUrl.origin)) {
  fail(`Add the exact API origin ${apiUrl.origin} to CSP connect-src in vercel.json.`)
}

if (process.env.VITE_ENABLE_ERROR_MONITORING === 'true') {
  const dsn = process.env.VITE_SENTRY_DSN
  if (!dsn) fail('Sentry is enabled but VITE_SENTRY_DSN is missing.')
  let sentryUrl
  try {
    sentryUrl = new URL(dsn)
  } catch {
    fail('VITE_SENTRY_DSN must be a valid HTTPS DSN.')
  }
  if (
    sentryUrl.protocol !== 'https:' ||
    !connectSources.some((source) => sourceAllowsOrigin(source, sentryUrl.origin))
  ) {
    fail('The Sentry DSN origin must be HTTPS and allowed by CSP connect-src.')
  }
}

console.log(`Validated ${process.env.VERCEL_ENV} API origin and monitoring configuration.`)
