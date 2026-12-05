import { apiClient } from './apiClient.js'

function unwrap(response) {
  return response.data?.data ?? response.data
}

export async function getMyAnalytics(range, signal) {
  return unwrap(await apiClient.get('/users/me/analytics', { params: { range }, signal }))
}

export async function getAdminAnalytics(range, signal) {
  return unwrap(await apiClient.get('/admin/analytics', { params: { range }, signal }))
}

export async function getAdminAuditLogs(params, signal) {
  return unwrap(await apiClient.get('/admin/audit-logs', { params, signal }))
}

export async function getNotifications(params, signal) {
  return unwrap(await apiClient.get('/notifications', { params, signal }))
}

export async function markNotificationRead(id) {
  return unwrap(await apiClient.patch(`/notifications/${encodeURIComponent(id)}`, { read: true }))
}

export async function markAllNotificationsRead() {
  return unwrap(await apiClient.patch('/notifications/read-all', {}))
}

export async function requestMyDataExport() {
  return unwrap(await apiClient.post('/users/me/data-export-request', { format: 'json' }))
}

export async function requestMyAccountDeletion() {
  return unwrap(
    await apiClient.post('/users/me/account-deletion-request', {
      confirmation: 'DELETE',
    }),
  )
}
