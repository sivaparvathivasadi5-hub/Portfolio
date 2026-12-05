import { apiClient } from './apiClient.js'

function unwrap(response) {
  return response.data?.data || response.data
}

export async function getGitHubProfile(username, signal) {
  return unwrap(
    await apiClient.get('/integrations/github/profile', { params: { username }, signal }),
  )
}

export async function getGitHubRepositories(username, signal) {
  return unwrap(await apiClient.get('/integrations/github/repos', { params: { username }, signal }))
}

export async function syncGitHubRepositories(payload = {}) {
  return unwrap(await apiClient.post('/integrations/github/sync', payload))
}

export async function getProjectDeployments(projectId, signal) {
  return unwrap(
    await apiClient.get(`/projects/${encodeURIComponent(projectId)}/deployments`, { signal }),
  )
}

export async function createProjectDeployment(projectId, payload) {
  return unwrap(
    await apiClient.post(`/projects/${encodeURIComponent(projectId)}/deployments`, payload),
  )
}

export async function updateProjectDeployment(projectId, deploymentId, payload) {
  return unwrap(
    await apiClient.patch(
      `/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}`,
      payload,
    ),
  )
}

export async function deleteProjectDeployment(projectId, deploymentId) {
  return unwrap(
    await apiClient.delete(
      `/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}`,
    ),
  )
}

export async function checkProjectDeployment(projectId, deploymentId) {
  return unwrap(
    await apiClient.post(
      `/projects/${encodeURIComponent(projectId)}/deployments/${encodeURIComponent(deploymentId)}/check`,
    ),
  )
}

export function normalizeRepositoryPage(result) {
  const items = Array.isArray(result) ? result : result?.items || result?.repositories || []
  return {
    items: Array.isArray(items) ? items : [],
    cachedAt: result?.cachedAt || result?.cacheTimestamp || null,
    total: Number(result?.total ?? items.length),
  }
}

export function normalizeDeploymentList(result) {
  const items = Array.isArray(result) ? result : result?.items || result?.deployments || []
  return Array.isArray(items) ? items : []
}
