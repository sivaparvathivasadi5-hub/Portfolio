import { apiClient } from './apiClient.js'

export async function updateMyPreferences(preferences) {
  const response = await apiClient.patch('/users/me/preferences', preferences)
  return response.data
}
