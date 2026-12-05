import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Table } from '@/components/ui/index.js'
import { formatNumber } from '@/utils/formatters.js'

function numericValue(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) && number >= 0 ? number : null
}

export default function AccessibleBarChart({ title, data, nameKey = 'date', valueKey = 'count' }) {
  const { t } = useTranslation()
  const id = useId()
  const rows = Array.isArray(data)
    ? data
        .map((item, index) => ({
          id: item.id ?? `${item[nameKey] ?? item.label ?? index}-${index}`,
          label: String(item[nameKey] ?? item.label ?? t('analytics.unknownPeriod')),
          value: numericValue(item[valueKey] ?? item.value),
        }))
        .filter((row) => row.value !== null)
    : []
  const max = Math.max(1, ...rows.map((row) => row.value))
  const columns = [
    { key: 'label', label: t('analytics.period') },
    {
      key: 'value',
      label: t('analytics.value'),
      render: (row) => formatNumber(row.value),
    },
  ]

  return (
    <figure aria-labelledby={`${id}-title`} className="space-y-4">
      <figcaption id={`${id}-title`} className="text-base font-semibold">
        {title}
      </figcaption>
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
          {t('analytics.noMetrics')}
        </p>
      ) : (
        <>
          <div aria-hidden="true" className="grid gap-2">
            {rows.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[minmax(5rem,7rem)_1fr_auto] items-center gap-3 text-xs"
              >
                <span className="truncate text-muted">{row.label}</span>
                <span className="h-3 overflow-hidden rounded bg-canvas">
                  <span
                    className="block h-full rounded bg-leaf-600"
                    style={{ width: `${(row.value / max) * 100}%` }}
                  />
                </span>
                <span className="min-w-8 text-right font-semibold tabular-nums">
                  {formatNumber(row.value)}
                </span>
              </div>
            ))}
          </div>
          <Table caption={title} columns={columns} rows={rows} rowKey={(row) => row.id} />
        </>
      )}
    </figure>
  )
}
