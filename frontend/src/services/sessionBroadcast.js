const CHANNEL_NAME = 'portfolio-hub-session'
const STORAGE_EVENT_KEY = 'portfolio-hub-session-event'

export function createSessionBroadcast(onRemoteLogout) {
  const channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME)
  const onMessage = (event) => {
    if (event.data?.type === 'logout') onRemoteLogout()
  }
  const onStorage = (event) => {
    if (event.key === STORAGE_EVENT_KEY && event.newValue) onRemoteLogout()
  }
  if (channel) channel.addEventListener('message', onMessage)
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  return {
    broadcastLogout() {
      channel?.postMessage({ type: 'logout' })
      try {
        localStorage.setItem(STORAGE_EVENT_KEY, String(Date.now()))
      } catch {
        // BroadcastChannel remains available if storage is blocked.
      }
    },
    close() {
      channel?.removeEventListener('message', onMessage)
      channel?.close()
      if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage)
    },
  }
}
