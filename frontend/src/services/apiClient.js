import axios from 'axios'
import { getAccessToken, setAccessToken } from '@/utils/accessToken.js'

export function normalizeApiError(error) {
  const status = error?.response?.status ?? 0
  const data = error?.response?.data || {}
  const messageKeys = {
    0: 'networkError',
    401: 'unauthorized',
    403: 'forbidden',
    404: 'notFoundTitle',
    409: 'conflict',
    422: 'validationFailed',
    429: 'rateLimited',
  }
  const retryAfterHeader = error?.response?.headers?.['retry-after']
  const parsedRetryAfter = Number(retryAfterHeader)
  const retryAfterSeconds = Number.isFinite(parsedRetryAfter)
    ? Math.max(0, parsedRetryAfter)
    : retryAfterHeader
      ? Math.max(0, Math.ceil((Date.parse(retryAfterHeader) - Date.now()) / 1000))
      : undefined
  return {
    status,
    code:
      data.code ||
      (status >= 500 ? 'SERVER_ERROR' : status === 0 ? 'NETWORK_ERROR' : 'REQUEST_ERROR'),
    message: messageKeys[status] || (status >= 500 ? 'serverError' : 'requestFailed'),
    fieldErrors: data.fieldErrors || data.errors || {},
    retryAfterSeconds,
  }
}

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'
let onSessionExpired = () => {}

async function refreshSession(apiBaseURL) {
  const response = await axios.post(
    `${apiBaseURL.replace(/\/$/, '')}/auth/refresh`,
    {},
    { withCredentials: true },
  )
  return response.data?.accessToken
}

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler || (() => {})
}

export function createApiClient({
  apiBaseURL = baseURL,
  getToken = getAccessToken,
  setToken = setAccessToken,
  refresh,
  logout = () => onSessionExpired(),
  adapter,
} = {}) {
  const client = axios.create({ baseURL: apiBaseURL, withCredentials: true, adapter })
  const refreshAccessToken = refresh || (() => refreshSession(apiBaseURL))
  let refreshPromise = null
  client.interceptors.request.use((config) => {
    const token = getToken()
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  })
  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const config = error.config
      if (
        error.response?.status === 401 &&
        config &&
        !config.skipAuthRefresh &&
        !config._retried &&
        !config.url?.includes('/auth/refresh')
      ) {
        config._retried = true
        try {
          refreshPromise ||= Promise.resolve()
            .then(refreshAccessToken)
            .finally(() => {
              refreshPromise = null
            })
          const token = await refreshPromise
          if (!token) throw new Error('Refresh did not return an access token')
          setToken(token)
          config.headers = config.headers || {}
          config.headers.Authorization = `Bearer ${token}`
          return client(config)
        } catch {
          setToken(null)
          logout()
          throw normalizeApiError(error)
        }
      }
      if (error.response?.status === 401 && !config?.skipAuthRefresh) {
        setToken(null)
        logout()
      }
      throw normalizeApiError(error)
    },
  )
  return client
}

export const apiClient = createApiClient({ logout: () => onSessionExpired() })
