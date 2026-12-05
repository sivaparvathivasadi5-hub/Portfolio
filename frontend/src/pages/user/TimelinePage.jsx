import React, { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Skeleton,
  Textarea,
  useToast,
} from '@/components/ui/index.js'
import {
  useCreatePortfolioItem,
  useDeletePortfolioItem,
  usePortfolioItems,
  useUpdatePortfolioItem,
} from '@/hooks/usePortfolioData.js'
import {
  timelineSchema,
  normalizeVisibility,
  sanitizeDescription,
} from '@/utils/validators/portfolio.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { PortfolioLoadError, VisibilityLabel } from './UserStates.jsx'

const emptyTimelineItem = {
  title: '',
  organization: '',
  location: '',
  startDate: '',
  endDate: '',
  present: false,
  description: '',
  isPublic: false,
}

function monthValue(value) {
  if (!value) return ''
  const match = String(value).match(/^(\d{4}-\d{2})/)
  return match?.[1] || ''
}

function TimelineForm({ item, onSave, onClose, onDirtyChange, busy }) {
  const { t } = useTranslation('user')
  const {
    register,
    handleSubmit,
    setError,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(timelineSchema),
    defaultValues: item || emptyTimelineItem,
  })
  const present = watch('present')
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))
  React.useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])
  const save = async (values) => {
    try {
      await onSave({ ...values, description: sanitizeDescription(values.description) })
    } catch (error) {
      for (const field of ['title', 'organization', 'startDate', 'endDate'])
        if (error.fieldErrors?.[field]) setError(field, { message: t('serverFieldError') })
      setError('root.server', { message: t('timelineSaveError') })
    }
  }
  const close = () => {
    if (isDirty && !window.confirm(t('discardChangesConfirm'))) return
    onClose()
  }
  return (
    <form className="grid gap-4" onSubmit={handleSubmit(save)} noValidate>
      <Input
        label={t('timelineTitle')}
        maxLength={120}
        {...register('title')}
        error={errors.title?.message}
      />
      <Input
        label={t('organization')}
        maxLength={120}
        {...register('organization')}
        error={errors.organization?.message}
      />
      <Input
        label={t('timelineLocation')}
        maxLength={120}
        {...register('location')}
        error={errors.location?.message}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label={t('startDate')}
          type="month"
          {...register('startDate')}
          error={errors.startDate?.message}
        />
        <Input
          label={t('endDate')}
          type="month"
          disabled={present}
          {...register('endDate')}
          error={errors.endDate?.message}
        />
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-leaf-700"
          checked={Boolean(present)}
          onChange={(event) => {
            setValue('present', event.target.checked, { shouldDirty: true })
            if (event.target.checked) setValue('endDate', '', { shouldDirty: true })
          }}
        />
        {t('present')}
      </label>
      <Textarea
        label={t('timelineDescription')}
        rows={4}
        maxLength={3000}
        {...register('description')}
        error={errors.description?.message}
      />
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-leaf-700" {...register('isPublic')} />
        {t('publicItem')}
      </label>
      {errors.root?.server && (
        <p role="alert" className="text-sm text-red-700">
          {errors.root.server.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={close}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={busy || isSubmitting}>
          {busy || isSubmitting ? t('saving') : t('saveItem')}
        </Button>
      </div>
    </form>
  )
}

export default function TimelinePage({ resource = 'education' }) {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const education = resource === 'education'
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState(null)
  const [editorDirty, setEditorDirty] = useState(false)
  const [deleteItem, setDeleteItem] = useState(null)
  const query = usePortfolioItems(resource, { page, pageSize: 8 })
  const createMutation = useCreatePortfolioItem(resource)
  const updateMutation = useUpdatePortfolioItem(resource)
  const deleteMutation = useDeletePortfolioItem(resource)
  const items = query.data?.items || []
  const titleKey = education ? 'educationTitle' : 'experienceTitle'
  const emptyTitle = education ? 'educationEmptyTitle' : 'experienceEmptyTitle'
  const emptyDescription = education ? 'educationEmptyDescription' : 'experienceEmptyDescription'
  const closeEditor = () => {
    if (editorDirty && !window.confirm(t('discardChangesConfirm'))) return
    setEditorDirty(false)
    setEditor(null)
  }
  const save = async (payload) => {
    if (editor?.id) await updateMutation.mutateAsync({ id: editor.id, payload })
    else await createMutation.mutateAsync(payload)
    setEditorDirty(false)
    setEditor(null)
    showToast({ title: t('timelineSaved'), tone: 'success' })
  }
  const toggle = async (item) => {
    try {
      await updateMutation.mutateAsync({
        id: item.id || item._id,
        payload: { isPublic: !normalizeVisibility(item) },
      })
    } catch {
      showToast({ title: t('timelineSaveError'), tone: 'error' })
    }
  }
  const remove = async () => {
    try {
      await deleteMutation.mutateAsync(deleteItem.id || deleteItem._id)
      setDeleteItem(null)
      showToast({ title: t('timelineDeleted'), tone: 'success' })
    } catch {
      showToast({ title: t('timelineDeleteError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('profile')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t(titleKey)}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {t(education ? 'educationDescription' : 'experienceDescription')}
          </p>
        </div>
        <Button
          onClick={() => {
            setEditor({})
            setEditorDirty(false)
          }}
        >
          <Plus size={17} />
          {t(education ? 'addEducation' : 'addExperience')}
        </Button>
      </header>
      {query.isLoading ? (
        <div className="grid gap-3">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={t(emptyTitle)}
          description={t(emptyDescription)}
          action={
            <Button
              onClick={() => {
                setEditor({})
                setEditorDirty(false)
              }}
            >
              <Plus size={16} />
              {t(education ? 'addEducation' : 'addExperience')}
            </Button>
          }
        />
      ) : (
        <>
          <ol className="grid gap-3">
            {items.map((item) => (
              <li key={item.id || item._id}>
                <Card>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="break-words font-semibold">{item.title}</h2>
                      <p className="mt-1 break-words text-sm text-muted">
                        {item.organization}
                        {item.location ? ` · ${item.location}` : ''}
                      </p>
                      <p className="mt-2 text-xs text-muted">
                        {monthValue(item.startDate)} –{' '}
                        {item.present || item.current ? t('present') : monthValue(item.endDate)}
                      </p>
                      {item.description && (
                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <VisibilityLabel isPublic={normalizeVisibility(item)} />
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setEditor({
                          ...item,
                          id: item.id || item._id,
                          startDate: monthValue(item.startDate),
                          endDate: monthValue(item.endDate),
                          present: Boolean(item.present || item.current),
                          isPublic: normalizeVisibility(item),
                        })
                        setEditorDirty(false)
                      }}
                    >
                      {t('edit')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void toggle(item)}
                      disabled={updateMutation.isPending}
                    >
                      {normalizeVisibility(item) ? t('hidePublic') : t('showPublic')}
                    </Button>
                    <Button
                      variant="ghost"
                      aria-label={t('delete')}
                      onClick={() => setDeleteItem(item)}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ol>
          <Pagination
            page={page}
            pageCount={query.data?.pageCount || 1}
            onPageChange={setPage}
            label={t('pagination')}
            previousLabel={t('previous')}
            nextLabel={t('next')}
          />
        </>
      )}
      <Modal
        open={Boolean(editor)}
        onClose={closeEditor}
        title={t(
          editor?.id
            ? education
              ? 'editEducation'
              : 'editExperience'
            : education
              ? 'addEducation'
              : 'addExperience',
        )}
        labelledBy="timeline-editor-title"
      >
        <TimelineForm
          key={editor?.id || 'new'}
          item={editor?.id ? editor : undefined}
          onSave={save}
          onClose={closeEditor}
          onDirtyChange={setEditorDirty}
          busy={createMutation.isPending || updateMutation.isPending}
        />
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteItem)}
        onClose={() => setDeleteItem(null)}
        onConfirm={remove}
        title={t('confirmDeleteTitle')}
        message={t('confirmDeleteMessage')}
        confirmLabel={deleteMutation.isPending ? t('saving') : t('confirmDelete')}
        cancelLabel={t('cancel')}
        busy={deleteMutation.isPending}
      />
    </div>
  )
}
