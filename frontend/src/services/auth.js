import { apiClient } from './apiClient.js'
import { getAccessToken } from '@/utils/accessToken.js'

function unwrap(response) {
  return response.data?.data || response.data
}

export async function loginRequest(credentials) {
  return unwrap(await apiClient.post('/auth/login', credentials, { skipAuthRefresh: true }))
}

export async function refreshRequest() {
  return unwrap(await apiClient.post('/auth/refresh', {}, { skipAuthRefresh: true }))
}

export async function logoutRequest() {
  const token = getAccessToken()
  return unwrap(
    await apiClient.post(
      '/auth/logout',
      {},
      {
        skipAuthRefresh: true,
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      },
    ),
  )
}

export async function currentUserRequest() {
  return unwrap(await apiClient.get('/auth/me'))
}

export async function forgotPasswordRequest(email) {
  return unwrap(await apiClient.post('/auth/forgot-password', { email }, { skipAuthRefresh: true }))
}

export async function resetPasswordRequest({ token, password }) {
  return unwrap(
    await apiClient.post('/auth/reset-password', { token, password }, { skipAuthRefresh: true }),
  )
}

export async function forceChangePasswordRequest({ newPassword }) {
  // Assumed contract: protected POST /auth/change-password for invited first-login users.
  return unwrap(await apiClient.post('/auth/change-password', { newPassword }))
}

export async function registerUserRequest({ name, email, password }) {
  // Assumed contract: registration is gated by VITE_ENABLE_REGISTRATION and always creates a user.
  return unwrap(
    await apiClient.post(
      '/auth/register',
      { name, email, password, role: 'user' },
      { skipAuthRefresh: true },
    ),
  )
}
