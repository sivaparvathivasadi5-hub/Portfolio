import axios from 'axios'
import i18n from '../i18n.js'
const api = axios.create({ baseURL: import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1', timeout: 10000, withCredentials: true, headers: { 'Content-Type': 'application/json' } })
let csrfToken = ''
export function setCsrfToken(token) { csrfToken = token || '' }
api.interceptors.request.use((config) => {
  if (!['get', 'head', 'options'].includes((config.method || 'get').toLowerCase()) && csrfToken) config.headers['X-CSRF-Token'] = csrfToken
  return config
})
api.interceptors.response.use(response => response, error => {
  const code = error.response?.data?.error?.code
  const key = `common:errors.${code || 'GENERIC'}`
  const message = i18n.exists(key) ? i18n.t(key) : i18n.t('common:genericError')
  if (error.response?.data?.error) error.response.data.error.message = message
  error.localizedMessage = message
  return Promise.reject(error)
})
export default api
