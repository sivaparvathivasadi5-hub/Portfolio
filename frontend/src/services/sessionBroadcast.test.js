import { afterEach, describe, expect, it, vi } from 'vitest'
import { createSessionBroadcast } from './sessionBroadcast.js'

const channelGroups = new Map()
class FakeBroadcastChannel {
  constructor(name) {
    this.name = name
    this.listeners = new Set()
    const group = channelGroups.get(name) || new Set()
    group.add(this)
    channelGroups.set(name, group)
  }
  addEventListener(type, listener) {
    if (type === 'message') this.listeners.add(listener)
  }
  removeEventListener(type, listener) {
    if (type === 'message') this.listeners.delete(listener)
  }
  postMessage(data) {
    for (const channel of channelGroups.get(this.name) || []) {
      if (channel !== this)
        queueMicrotask(() => channel.listeners.forEach((listener) => listener({ data })))
    }
  }
  close() {
    channelGroups.get(this.name)?.delete(this)
  }
}

const originalBroadcastChannel = globalThis.BroadcastChannel

afterEach(() => {
  if (originalBroadcastChannel) globalThis.BroadcastChannel = originalBroadcastChannel
  else delete globalThis.BroadcastChannel
  channelGroups.clear()
})

describe('cross-tab logout broadcast', () => {
  it('notifies a sibling tab when a session ends', async () => {
    globalThis.BroadcastChannel = FakeBroadcastChannel
    const remoteLogout = vi.fn()
    const firstTab = createSessionBroadcast(vi.fn())
    const secondTab = createSessionBroadcast(remoteLogout)
    firstTab.broadcastLogout()
    await vi.waitFor(() => expect(remoteLogout).toHaveBeenCalledOnce())
    firstTab.close()
    secondTab.close()
  })
})
