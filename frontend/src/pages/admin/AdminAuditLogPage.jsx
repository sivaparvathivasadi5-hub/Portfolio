import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download, Search } from 'lucide-react'
import {
  Button,
  Card,
  EmptyState,
  Input,
  Pagination,
  Skeleton,
  Table,
} from '@/components/ui/index.js'
import { useAdminAuditLogs } from '@/hooks/usePhase10.js'
import { useToast } from '@/context/ToastContext.jsx'
import { formatDate } from '@/utils/formatters.js'
import { auditRecordsToCsv, normalizeAuditRecord } from '@/utils/auditLog.js'
import { AdminLoadError } from './AdminStates.jsx'

const PAGE_SIZE = 20

function displayDate(value) {
  return value && Number.isFinite(Date.parse(value))
    ? formatDate(value, { dateStyle: 'medium', timeStyle: 'short' })
    : '—'
}

export default function AdminAuditLogPage() {
  const { t } = useTranslation('admin')
  const { showToast } = useToast()
  const [draftFilters, setDraftFilters] = useState({
    actor: '',
    action: '',
    resource: '',
    startDate: '',
    endDate: '',
  })
  const [filters, setFilters] = useState(draftFilters)
  const [page, setPage] = useState(1)
  const query = useAdminAuditLogs({ ...filters, page, pageSize: PAGE_SIZE })
  const rows = (query.data?.items || []).map((record) => ({
    ...normalizeAuditRecord(record),
    id: record.id || record._id || `${record.createdAt || record.timestamp}-${record.action}`,
  }))
  const columns = [
    { key: 'actor', label: t('audit.actor') },
    { key: 'action', label: t('audit.action') },
    { key: 'resourceType', label: t('audit.resource') },
    { key: 'resourceId', label: t('audit.resourceId') },
    {
      key: 'createdAt',
      label: t('audit.date'),
      render: (row) => displayDate(row.createdAt),
    },
  ]

  const updateDraft = (field) => (event) =>
    setDraftFilters((current) => ({ ...current, [field]: event.target.value }))

  const applyFilters = (event) => {
    event.preventDefault()
    setFilters(
      Object.fromEntries(Object.entries(draftFilters).map(([key, value]) => [key, value.trim()])),
    )
    setPage(1)
  }

  const downloadCsv = () => {
    if (!rows.length) return
    const csv = auditRecordsToCsv(rows, [
      t('audit.actor'),
      t('audit.action'),
      t('audit.resource'),
      t('audit.resourceId'),
      t('audit.date'),
    ])
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'audit-log-current-page.csv'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    showToast({ title: t('audit.exportSuccess'), tone: 'success' })
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
          {t('audit.eyebrow')}
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('audit.title')}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('audit.description')}</p>
      </header>

      <Card>
        <form onSubmit={applyFilters} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Input
            label={t('audit.actor')}
            value={draftFilters.actor}
            onChange={updateDraft('actor')}
          />
          <Input
            label={t('audit.action')}
            value={draftFilters.action}
            onChange={updateDraft('action')}
          />
          <Input
            label={t('audit.resource')}
            value={draftFilters.resource}
            onChange={updateDraft('resource')}
          />
          <Input
            label={t('audit.startDate')}
            type="date"
            value={draftFilters.startDate}
            onChange={updateDraft('startDate')}
          />
          <Input
            label={t('audit.endDate')}
            type="date"
            value={draftFilters.endDate}
            onChange={updateDraft('endDate')}
          />
          <div className="flex flex-wrap gap-3 sm:col-span-2 xl:col-span-5">
            <Button type="submit">
              <Search size={16} aria-hidden="true" />
              {t('audit.applyFilters')}
            </Button>
            <Button
              variant="secondary"
              onClick={downloadCsv}
              disabled={query.isLoading || rows.length === 0}
              title={t('audit.exportCurrentPage')}
            >
              <Download size={16} aria-hidden="true" />
              {t('audit.exportCsv')}
            </Button>
          </div>
        </form>
      </Card>

      {query.isLoading ? (
        <div className="grid gap-3" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-14" />
          ))}
        </div>
      ) : query.isError ? (
        <AdminLoadError onRetry={() => query.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState title={t('audit.noRecords')} description={t('audit.noRecordsDescription')} />
      ) : (
        <>
          <Table caption={t('audit.tableCaption')} columns={columns} rows={rows} rowKey="id" />
          <Pagination
            page={query.data.page}
            pageCount={query.data.pageCount}
            onPageChange={setPage}
            label={t('audit.pagination')}
            previousLabel={t('previous')}
            nextLabel={t('next')}
          />
        </>
      )}
    </div>
  )
}
