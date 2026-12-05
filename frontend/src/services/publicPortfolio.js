import { apiClient } from './apiClient.js'

function unwrap(response) {
  return response.data?.data || response.data
}

export async function getPublicPortfolio(slug, signal) {
  return unwrap(
    await apiClient.get(`/public/${encodeURIComponent(slug)}`, {
      signal,
      skipAuthRefresh: true,
    }),
  )
}

export async function getPublicProjects(slug, signal) {
  return unwrap(
    await apiClient.get(`/public/${encodeURIComponent(slug)}/projects`, {
      signal,
      skipAuthRefresh: true,
    }),
  )
}

export async function sendPublicContactMessage(slug, payload) {
  return unwrap(
    await apiClient.post(`/public/${encodeURIComponent(slug)}/contact`, payload, {
      skipAuthRefresh: true,
    }),
  )
}

export async function getPublicDirectory(params, signal) {
  return unwrap(
    await apiClient.get('/public/directory', {
      params,
      signal,
      skipAuthRefresh: true,
    }),
  )
}

// These user actions are not described in the supplied backend contract.
export async function submitPortfolioForReview() {
  return unwrap(await apiClient.post('/users/me/portfolio/submit', {}))
}

export async function unpublishPortfolio() {
  return unwrap(await apiClient.post('/users/me/portfolio/unpublish', {}))
}
