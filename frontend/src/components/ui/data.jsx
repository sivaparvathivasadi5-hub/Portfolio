import React from 'react'
import { useState } from 'react'
import { Button } from './forms.jsx'

export function Badge({ tone = 'neutral', children }) {
  const tones = {
    neutral: 'bg-canvas text-muted',
    success: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
    warning: 'bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200',
    danger: 'bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}
    >
      {children}
    </span>
  )
}

export function Card({ title, description, children, className = '' }) {
  return (
    <section
      className={`rounded-2xl border border-line bg-white p-5 shadow-sm dark:bg-[#202923] ${className}`}
    >
      {(title || description) && (
        <header className="mb-4">
          <h3 className="font-semibold">{title}</h3>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </header>
      )}
      {children}
    </section>
  )
}

export function Table({ caption, columns, rows, rowKey = (row, index) => row.id ?? index }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-canvas text-xs uppercase tracking-wide text-muted">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-4 py-3">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {rows.map((row, index) => (
            <tr key={rowKey(row, index)}>
              {columns.map((column) => (
                <td key={column.key} className="px-4 py-3">
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Tabs({ tabs, label }) {
  const [active, setActive] = useState(0)
  const selected = tabs[active]
  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 border-b border-line">
        {tabs.map((tab, index) => (
          <button
            key={tab.label}
            type="button"
            role="tab"
            id={`tab-${index}`}
            aria-selected={active === index}
            aria-controls={`panel-${index}`}
            onClick={() => setActive(index)}
            className={`border-b-2 px-3 py-2 text-sm ${active === index ? 'border-leaf-600 font-semibold text-leaf-700' : 'border-transparent text-muted'}`}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`panel-${active}`}
        aria-labelledby={`tab-${active}`}
        tabIndex={0}
        className="py-4 text-sm"
      >
        {selected.content}
      </div>
    </div>
  )
}

export function Pagination({ page, pageCount, onPageChange, label, previousLabel, nextLabel }) {
  return (
    <nav aria-label={label} className="flex items-center justify-between gap-3">
      <Button
        variant="secondary"
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={page <= 1}
      >
        {previousLabel}
      </Button>
      <span aria-live="polite" className="text-sm text-muted">
        {page} / {pageCount}
      </span>
      <Button
        variant="secondary"
        onClick={() => onPageChange(Math.min(pageCount, page + 1))}
        disabled={page >= pageCount}
      >
        {nextLabel}
      </Button>
    </nav>
  )
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-line/70 dark:bg-[#354139] ${className}`}
    />
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-5 py-10 text-center">
      <h3 className="font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
