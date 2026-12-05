import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import {
  Badge,
  Button,
  Card,
  Input,
  Pagination,
  Select,
  Skeleton,
  useToast,
} from '@/components/ui/index.js'
import {
  useCheckDeployment,
  useCreateDeployment,
  useDeleteDeployment,
  useProjectDeployments,
  useUpdateDeployment,
} from '@/hooks/useGitHubIntegration.js'
import { isSafeHttpUrl } from '@/utils/validators/portfolio.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { PortfolioLoadError } from './UserStates.jsx'
import { formatDate } from '@/utils/formatters.js'

const deploymentSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .max(2048)
    .superRefine((value, context) => {
      if (!isSafeHttpUrl(value))
        context.addIssue({ code: 'custom', params: { translationKey: 'invalidUrl' } })
    }),
  environment: z.enum(['development', 'staging', 'production']),
  status: z.enum(['active', 'inactive', 'failed']),
})

function itemId(item) {
  return item.id || item._id
}

function formatCheckedAt(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? null
    : formatDate(date, { dateStyle: 'medium', timeStyle: 'short' })
}

export default function DeploymentEditor({ projectId }) {
  const { t } = useTranslation(['user', 'validation'])
  const { showToast } = useToast()
  const query = useProjectDeployments(projectId)
  const create = useCreateDeployment(projectId)
  const update = useUpdateDeployment(projectId)
  const remove = useDeleteDeployment(projectId)
  const check = useCheckDeployment(projectId)
  const [editingId, setEditingId] = useState(null)
  const [page, setPage] = useState(1)
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(deploymentSchema),
    defaultValues: { url: '', environment: 'production', status: 'active' },
  })
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))
  const deployments = useMemo(() => (Array.isArray(query.data) ? query.data : []), [query.data])
  const pageSize = 5
  const pageCount = Math.max(1, Math.ceil(deployments.length / pageSize))
  const visibleDeployments = deployments.slice((page - 1) * pageSize, page * pageSize)

  useEffect(() => {
    const selected = deployments.find((item) => String(itemId(item)) === String(editingId))
    if (selected)
      reset({
        url: selected.url || '',
        environment: selected.environment || 'production',
        status: selected.status || 'active',
      })
    else reset({ url: '', environment: 'production', status: 'active' })
  }, [deployments, editingId, reset])

  const save = async (values) => {
    try {
      if (editingId) await update.mutateAsync({ deploymentId: editingId, payload: values })
      else await create.mutateAsync(values)
      setEditingId(null)
      reset({ url: '', environment: 'production', status: 'active' })
      showToast({ title: t('deploymentSaved'), tone: 'success' })
    } catch (error) {
      if (error.status === 403)
        showToast({ title: t('requestFailed', { ns: 'errors' }), tone: 'error' })
      else if (error.status === 404) showToast({ title: t('projectNotFound'), tone: 'error' })
      else showToast({ title: t('deploymentSaveError'), tone: 'error' })
      for (const field of ['url', 'environment', 'status']) {
        if (error.fieldErrors?.[field]) setError(field, { message: t('serverFieldError') })
      }
    }
  }

  const deleteDeployment = async (deploymentId) => {
    try {
      await remove.mutateAsync(deploymentId)
      if (String(editingId) === String(deploymentId)) setEditingId(null)
      showToast({ title: t('deploymentDeleted'), tone: 'success' })
    } catch (error) {
      showToast({
        title: error.status === 404 ? t('projectNotFound') : t('deploymentDeleteError'),
        tone: 'error',
      })
    }
  }

  const checkNow = async (deploymentId) => {
    try {
      await check.mutateAsync(deploymentId)
      showToast({ title: t('deploymentChecked'), tone: 'success' })
    } catch (error) {
      showToast({
        title:
          error.status === 429 || error.status === 403
            ? t('deploymentCheckLimited')
            : t('deploymentCheckError'),
        tone: 'error',
      })
    }
  }

  return (
    <Card title={t('deploymentsTitle')} description={t('deploymentsDescription')}>
      {query.isLoading ? (
        <div className="grid gap-3" aria-busy="true">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : (
        <>
          {deployments.length === 0 && (
            <p className="mb-4 rounded-xl bg-canvas p-4 text-sm text-muted">
              {t('deploymentsEmpty')}
            </p>
          )}
          <ul className="mb-5 grid gap-3">
            {visibleDeployments.map((deployment) => {
              const id = itemId(deployment)
              const checked = formatCheckedAt(deployment.lastCheckedAt || deployment.lastChecked)
              return (
                <li
                  key={id}
                  className="flex flex-col gap-3 rounded-2xl border border-line p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    {isSafeHttpUrl(deployment.url) ? (
                      <a
                        className="break-all text-sm font-semibold text-leaf-700 underline"
                        href={isSafeHttpUrl(deployment.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {deployment.url}
                      </a>
                    ) : (
                      <span className="break-all text-sm font-semibold">{deployment.url}</span>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span>
                        {t(`environment.${deployment.environment}`, {
                          defaultValue: deployment.environment,
                        })}
                      </span>
                      <span aria-hidden="true">·</span>
                      <Badge
                        tone={
                          deployment.status === 'active'
                            ? 'success'
                            : deployment.status === 'failed'
                              ? 'danger'
                              : 'neutral'
                        }
                      >
                        {t(`deploymentStatus.${deployment.status}`, {
                          defaultValue: deployment.status,
                        })}
                      </Badge>
                      {checked && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{t('lastChecked', { date: checked })}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      className="min-h-9 px-3 py-1.5"
                      onClick={() => setEditingId(id)}
                    >
                      {t('edit')}
                    </Button>
                    <Button
                      variant="secondary"
                      className="min-h-9 px-3 py-1.5"
                      disabled={check.isPending}
                      onClick={() => void checkNow(id)}
                    >
                      {check.isPending ? t('checking') : t('checkNow')}
                    </Button>
                    <Button
                      variant="danger"
                      className="min-h-9 px-3 py-1.5"
                      disabled={remove.isPending}
                      onClick={() => void deleteDeployment(id)}
                    >
                      {t('delete')}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
          {deployments.length > pageSize && (
            <Pagination
              page={page}
              pageCount={pageCount}
              onPageChange={setPage}
              label={t('deploymentPagination')}
              previousLabel={t('previous')}
              nextLabel={t('next')}
            />
          )}
          <form
            className="grid gap-4 rounded-2xl border border-line p-4 sm:grid-cols-3"
            onSubmit={handleSubmit(save)}
            noValidate
          >
            <Input
              label={t('deploymentUrl')}
              placeholder={t('deploymentUrlPlaceholder')}
              {...register('url')}
              error={errors.url?.message}
            />
            <Select label={t('deploymentEnvironment')} {...register('environment')}>
              <option value="development">{t('environment.development')}</option>
              <option value="staging">{t('environment.staging')}</option>
              <option value="production">{t('environment.production')}</option>
            </Select>
            <Select label={t('deploymentStatusLabel')} {...register('status')}>
              <option value="active">{t('deploymentStatus.active')}</option>
              <option value="inactive">{t('deploymentStatus.inactive')}</option>
              <option value="failed">{t('deploymentStatus.failed')}</option>
            </Select>
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-3">
              {editingId && (
                <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>
                  {t('cancel')}
                </Button>
              )}
              <Button type="submit" disabled={isSubmitting || create.isPending || update.isPending}>
                {create.isPending || update.isPending
                  ? t('saving')
                  : editingId
                    ? t('saveDeployment')
                    : t('addDeployment')}
              </Button>
            </div>
          </form>
        </>
      )}
    </Card>
  )
}
