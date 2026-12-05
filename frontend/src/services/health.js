import axios from 'axios'

export async function checkHealth({ signal } = {}) {
  const configured = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1'
  const url = new URL('/health', new URL(configured, window.location.origin))
  const response = await axios.get(url.toString(), { timeout: 5000, signal })
  return response.data
}
