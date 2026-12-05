import { apiClient } from './apiClient.js'

function unwrap(response) {
  return response.data?.data || response.data
}

export async function getAdminDashboard(signal) {
  return unwrap(await apiClient.get('/admin/dashboard', { signal }))
}

export async function getAdminUsers(params, signal) {
  return unwrap(await apiClient.get('/admin/users', { params, signal }))
}

export async function createAdminUser(payload) {
  return unwrap(await apiClient.post('/admin/users', { ...payload, role: 'user' }))
}

export async function updateAdminUser(id, payload) {
  return unwrap(await apiClient.patch(`/admin/users/${encodeURIComponent(id)}`, payload))
}

export async function updateAdminUserStatus(id, { status, reason }) {
  return unwrap(
    await apiClient.patch(`/admin/users/${encodeURIComponent(id)}/status`, { status, reason }),
  )
}

export async function getAdminReviews(params, signal) {
  return unwrap(await apiClient.get('/admin/reviews', { params, signal }))
}

export async function getAdminReview(id, signal) {
  const result = await getAdminReviews({ id, page: 1, pageSize: 1 }, signal)
  if (result?.item) return result.item
  if (result?.review) return result.review
  if (Array.isArray(result?.items))
    return result.items.find((item) => String(item.id || item._id) === String(id))
  if (Array.isArray(result))
    return result.find((item) => String(item.id || item._id) === String(id))
  return result?.id || result?._id ? result : null
}

export async function updateAdminReview(id, payload) {
  return unwrap(await apiClient.patch(`/admin/reviews/${encodeURIComponent(id)}`, payload))
}

export function normalizePage(result, fallbackPage = 1, fallbackPageSize = 10) {
  const candidate = Array.isArray(result) ? result : result?.items || result?.data || []
  const items = Array.isArray(candidate) ? candidate : []
  const total = Number(result?.total ?? result?.totalCount ?? items.length)
  const page = Number(result?.page ?? fallbackPage)
  const reportedPageSize = Number(result?.pageSize ?? fallbackPageSize)
  const pageSize =
    Number.isFinite(reportedPageSize) && reportedPageSize > 0 ? reportedPageSize : fallbackPageSize
  return {
    items,
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Number(result?.pageCount ?? Math.ceil(total / pageSize) ?? 1)),
  }
}
