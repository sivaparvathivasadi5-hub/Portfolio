const dotenv = require('dotenv')
dotenv.config()

const accessSecret = process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET
const required = ['MONGODB_URI', 'CLIENT_ORIGIN', 'PUBLIC_BASE_URL']
if (!accessSecret) required.push('JWT_ACCESS_SECRET')
const missing = required.filter((key) => !process.env[key])
if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`)

const port = Number(process.env.PORT || 5000)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('PORT must be a valid TCP port')
if (accessSecret.length < 32) throw new Error('JWT_ACCESS_SECRET must be at least 32 characters')
let clientOrigin
try {
  clientOrigin = new URL(process.env.CLIENT_ORIGIN)
  if (!['http:', 'https:'].includes(clientOrigin.protocol) || clientOrigin.origin !== process.env.CLIENT_ORIGIN.replace(/\/$/, '')) throw new Error()
  if (process.env.NODE_ENV === 'production' && clientOrigin.protocol !== 'https:') throw new Error()
} catch { throw new Error('CLIENT_ORIGIN must be a valid origin URL (https in production)') }
let publicBaseUrl
try {
  publicBaseUrl = new URL(process.env.PUBLIC_BASE_URL)
  if (!['http:', 'https:'].includes(publicBaseUrl.protocol) || publicBaseUrl.username || publicBaseUrl.password || publicBaseUrl.search || publicBaseUrl.hash) throw new Error()
  if (process.env.NODE_ENV === 'production' && publicBaseUrl.protocol !== 'https:') throw new Error()
} catch { throw new Error('PUBLIC_BASE_URL must be a valid public http or https URL (https in production)') }
const normalizedPublicBaseUrl = publicBaseUrl.toString().replace(/\/$/, '')

if (process.env.NODE_ENV === 'production') {
  const cloudinaryMissing = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'].filter(key => !process.env[key])
  if (cloudinaryMissing.length) throw new Error(`Missing required production environment variables: ${cloudinaryMissing.join(', ')}`)
}

module.exports = Object.freeze({ nodeEnv: process.env.NODE_ENV || 'development', port, clientOrigin: clientOrigin.origin, mongoUri: process.env.MONGODB_URI, jwtSecret: accessSecret, publicBaseUrl: normalizedPublicBaseUrl, cookieSecure: process.env.NODE_ENV === 'production' })
