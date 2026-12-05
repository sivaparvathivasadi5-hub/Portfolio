import { apiClient } from './apiClient.js'

const resourcePaths = {
  projects: '/projects',
  skills: '/skills',
  socialLinks: '/social-links',
  education: '/education',
  experience: '/experience',
  certificates: '/certificates',
}

function unwrap(response) {
  return response.data?.data || response.data
}

export async function getMyProfile(signal) {
  return unwrap(await apiClient.get('/users/me', { signal }))
}

export async function updateMyProfile(payload) {
  return unwrap(await apiClient.patch('/users/me', payload))
}

export async function checkSlugAvailability(slug, signal) {
  // Assumption: backend exposes this availability check; it is absent from the supplied contract.
  return unwrap(await apiClient.get('/users/me/slug-availability', { params: { slug }, signal }))
}

export async function getPortfolioItems(resource, params, signal) {
  return unwrap(await apiClient.get(resourcePaths[resource], { params, signal }))
}

export async function getPortfolioItem(resource, id, signal) {
  return unwrap(
    await apiClient.get(`${resourcePaths[resource]}/${encodeURIComponent(id)}`, { signal }),
  )
}

export async function createPortfolioItem(resource, payload) {
  return unwrap(await apiClient.post(resourcePaths[resource], payload))
}

export async function updatePortfolioItem(resource, id, payload) {
  return unwrap(
    await apiClient.patch(`${resourcePaths[resource]}/${encodeURIComponent(id)}`, payload),
  )
}

export async function deletePortfolioItem(resource, id) {
  return unwrap(await apiClient.delete(`${resourcePaths[resource]}/${encodeURIComponent(id)}`))
}

export function normalizePortfolioPage(result, page = 1, pageSize = 20) {
  const candidate = Array.isArray(result) ? result : result?.items || result?.data || []
  const items = Array.isArray(candidate) ? candidate : []
  const total = Number(result?.total ?? result?.totalCount ?? items.length)
  const size = Number(result?.pageSize ?? pageSize)
  const safeSize = Number.isFinite(size) && size > 0 ? size : pageSize
  return {
    items,
    total,
    page: Number(result?.page ?? page),
    pageSize: safeSize,
    pageCount: Math.max(1, Number(result?.pageCount ?? Math.ceil(total / safeSize))),
  }
}

export function portfolioResourcePath(resource) {
  return resourcePaths[resource]
}
