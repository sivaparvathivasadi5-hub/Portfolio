/* eslint-disable react-refresh/only-export-components */
import React from 'react'
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const dismiss = useCallback(
    (id) => setToasts((items) => items.filter((item) => item.id !== id)),
    [],
  )
  const showToast = useCallback(
    ({ title, description, tone = 'info' }) => {
      const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`
      setToasts((items) => [...items, { id, title, description, tone }])
      window.setTimeout(() => dismiss(id), 5000)
    },
    [dismiss],
  )
  const value = useMemo(() => ({ showToast, dismiss }), [showToast, dismiss])
  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport items={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  )
}

export function useToast() {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used within ToastProvider')
  return value
}

export function ToastViewport({ items = [], onDismiss }) {
  const { t } = useTranslation()
  return (
    <div
      className="fixed right-4 top-4 z-[60] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2"
      aria-live="polite"
      aria-relevant="additions text"
    >
      {items.map((item) => (
        <div
          key={item.id}
          role={item.tone === 'error' ? 'alert' : 'status'}
          className="flex items-start justify-between gap-3 rounded-xl border border-line bg-white p-4 shadow-soft dark:bg-[#202923]"
        >
          <div>
            <p className="text-sm font-semibold">{item.title}</p>
            {item.description && <p className="mt-1 text-xs text-muted">{item.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => onDismiss?.(item.id)}
            className="rounded-md p-1 text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600"
            aria-label={t('toast.dismiss')}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}
