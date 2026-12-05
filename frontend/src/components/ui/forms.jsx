import React from 'react'
import { useId } from 'react'
import { Upload } from 'lucide-react'

const controlClass =
  'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-leaf-500 focus:ring-2 focus:ring-leaf-500/20 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#202923] dark:text-[#edf2ec]'

export function Button({
  as: Element = 'button',
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}) {
  const variants = {
    primary:
      'bg-leaf-700 text-white hover:bg-leaf-600 dark:bg-leaf-100 dark:text-ink dark:hover:bg-white',
    secondary:
      'border border-line bg-white text-ink hover:bg-canvas dark:border-[#3a463d] dark:bg-[#202923] dark:text-[#edf2ec]',
    ghost: 'text-ink hover:bg-canvas dark:text-[#edf2ec] dark:hover:bg-[#27332b]',
    danger: 'bg-red-700 text-white hover:bg-red-800',
  }
  return (
    <Element
      {...(Element === 'button' ? { type } : {})}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-600 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </Element>
  )
}

export function Input({ label, error, hint, id, className = '', ...props }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return (
    <div className={className}>
      <label htmlFor={inputId} className="block text-sm font-medium text-ink dark:text-[#edf2ec]">
        {label}
      </label>
      <input
        id={inputId}
        className={controlClass}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
        {...props}
      />
      {hint && !error && (
        <p id={`${inputId}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export function Select({ label, error, id, children, className = '', ...props }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return (
    <div className={className}>
      <label htmlFor={inputId} className="block text-sm font-medium text-ink dark:text-[#edf2ec]">
        {label}
      </label>
      <select
        id={inputId}
        className={controlClass}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export function Textarea({ label, error, id, className = '', ...props }) {
  const generatedId = useId()
  const inputId = id || generatedId
  return (
    <div className={className}>
      <label htmlFor={inputId} className="block text-sm font-medium text-ink dark:text-[#edf2ec]">
        {label}
      </label>
      <textarea
        id={inputId}
        className={`${controlClass} min-h-28 resize-y`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

export function FileDropzone({
  label,
  hint,
  accept,
  onFiles,
  multiple = false,
  disabled = false,
  error,
}) {
  const id = useId()
  return (
    <div>
      <label
        htmlFor={id}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          if (!disabled) onFiles?.(Array.from(event.dataTransfer.files || []))
        }}
        className={`flex cursor-pointer flex-col items-center rounded-2xl border border-dashed ${error ? 'border-red-600' : 'border-line'} bg-white px-5 py-7 text-center transition hover:border-leaf-500 hover:bg-canvas focus-within:ring-2 focus-within:ring-leaf-500/30 dark:bg-[#202923] ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
      >
        <Upload aria-hidden="true" className="mb-2 text-leaf-600" size={22} />
        <span className="text-sm font-semibold">{label}</span>
        {hint && <span className="mt-1 text-xs text-muted">{hint}</span>}
      </label>
      <input
        id={id}
        className="sr-only"
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(event) => {
          onFiles?.(Array.from(event.target.files || []))
          event.target.value = ''
        }}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
