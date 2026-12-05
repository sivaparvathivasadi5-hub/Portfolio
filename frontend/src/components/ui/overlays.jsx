import React from 'react'
import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from './forms.jsx'

export function Modal({ open, onClose, title, children, labelledBy, className = '' }) {
  const { t } = useTranslation()
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    ref.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.()
      if (event.key === 'Tab' && ref.current) {
        const focusable = [
          ...ref.current.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ]
        if (!focusable.length) {
          event.preventDefault()
          ref.current.focus()
          return
        }
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previous?.focus?.()
    }
  }, [open])
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current?.()
      }}
    >
      <section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`w-full max-w-lg rounded-2xl border border-line bg-white p-5 shadow-soft outline-none dark:bg-[#202923] ${className}`}
      >
        <header className="mb-4 flex items-center justify-between gap-4">
          <h2 id={labelledBy} className="text-lg font-bold">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('components.close')}
            className="rounded-lg p-2 text-muted hover:bg-canvas focus-visible:outline focus-visible:outline-2 focus-visible:outline-leaf-600"
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}

export function Drawer({ open, onClose, title, children, labelledBy, side = 'right' }) {
  const { t } = useTranslation()
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    ref.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onCloseRef.current?.()
      if (event.key === 'Tab' && ref.current) {
        const focusable = [
          ...ref.current.querySelectorAll(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ]
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (!first) {
          event.preventDefault()
          ref.current.focus()
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previous?.focus?.()
    }
  }, [open])
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 bg-black/45"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current?.()
      }}
    >
      <aside
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`absolute inset-y-0 ${side === 'right' ? 'right-0' : 'left-0'} w-full max-w-sm overflow-auto bg-white p-5 shadow-soft dark:bg-[#202923]`}
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 id={labelledBy} className="text-lg font-bold">
            {title}
          </h2>
          <Button variant="ghost" onClick={onClose} aria-label={t('components.close')}>
            ×
          </Button>
        </div>
        {children}
      </aside>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel,
  cancelLabel,
  busy = false,
  children,
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} labelledBy="confirm-dialog-title">
      <p className="text-sm leading-6 text-muted">{message}</p>
      {children}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={busy}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
