import React, { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ExternalLink, Plus, Trash2 } from 'lucide-react'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  useToast,
} from '@/components/ui/index.js'
import {
  useCreatePortfolioItem,
  useDeletePortfolioItem,
  usePortfolioItems,
  useUpdatePortfolioItem,
} from '@/hooks/usePortfolioData.js'
import {
  isSafeHttpUrl,
  normalizeVisibility,
  socialLinkSchema,
} from '@/utils/validators/portfolio.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { PortfolioLoadError, VisibilityLabel } from './UserStates.jsx'

const defaultLink = { platform: 'linkedin', url: '', isPublic: false }

function LinkForm({ item, onSave, onClose, busy, onDirtyChange }) {
  const { t } = useTranslation('user')
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(socialLinkSchema), defaultValues: item || defaultLink })
  const platform = watch('platform')
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))
  React.useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])
  const save = async (values) => {
    try {
      await onSave(values)
    } catch (error) {
      if (error.fieldErrors?.url) setError('url', { message: t('serverFieldError') })
      else setError('root.server', { message: t('linkSaveError') })
    }
  }
  const close = () => {
    if (isDirty && !window.confirm(t('discardChangesConfirm'))) return
    onClose()
  }
  return (
    <form className="grid gap-4" onSubmit={handleSubmit(save)} noValidate>
      <Select label={t('platform')} {...register('platform')}>
        <option value="linkedin">{t('linkedin')}</option>
        <option value="github">{t('github')}</option>
        <option value="website">{t('website')}</option>
        <option value="behance">{t('behance')}</option>
        <option value="dribbble">{t('dribbble')}</option>
        <option value="other">{t('other')}</option>
      </Select>
      {platform === 'linkedin' && (
        <p className="rounded-xl bg-canvas p-3 text-xs leading-5 text-muted">
          {t('linkedinManual')}
        </p>
      )}
      <Input
        label={t('url')}
        type="url"
        placeholder={t('urlPlaceholder')}
        autoComplete="url"
        {...register('url')}
        error={errors.url?.message}
      />
      {errors.root?.server && (
        <p role="alert" className="text-sm text-red-700">
          {errors.root.server.message}
        </p>
      )}
      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-leaf-700" {...register('isPublic')} />
        {t('publicItem')}
      </label>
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

export default function SocialLinksPage() {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState(null)
  const [editorDirty, setEditorDirty] = useState(false)
  const [deleteItem, setDeleteItem] = useState(null)
  const query = usePortfolioItems('socialLinks', { page, pageSize: 12 })
  const createMutation = useCreatePortfolioItem('socialLinks')
  const updateMutation = useUpdatePortfolioItem('socialLinks')
  const deleteMutation = useDeletePortfolioItem('socialLinks')
  const items = query.data?.items || []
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
    showToast({ title: t('linkSaved'), tone: 'success' })
  }
  const toggle = async (item) => {
    try {
      await updateMutation.mutateAsync({
        id: item.id || item._id,
        payload: { isPublic: !normalizeVisibility(item) },
      })
    } catch {
      showToast({ title: t('linkSaveError'), tone: 'error' })
    }
  }
  const remove = async () => {
    try {
      await deleteMutation.mutateAsync(deleteItem.id || deleteItem._id)
      setDeleteItem(null)
      showToast({ title: t('linkDeleted'), tone: 'success' })
    } catch {
      showToast({ title: t('linkDeleteError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('profile')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('linksTitle')}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('linksDescription')}</p>
        </div>
        <Button
          onClick={() => {
            setEditor({})
            setEditorDirty(false)
          }}
        >
          <Plus size={17} />
          {t('addLink')}
        </Button>
      </header>
      {query.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={t('linksEmptyTitle')}
          description={t('linksEmptyDescription')}
          action={
            <Button
              onClick={() => {
                setEditor({})
                setEditorDirty(false)
              }}
            >
              <Plus size={16} />
              {t('addLink')}
            </Button>
          }
        />
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2">
            {items.map((item) => {
              const safeUrl = isSafeHttpUrl(item.url)
              return (
                <li key={item.id || item._id}>
                  <Card className="h-full">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-semibold">{t(item.platform || 'other')}</h2>
                        {safeUrl ? (
                          <a
                            className="mt-2 inline-flex max-w-full items-center gap-2 break-all text-sm text-leaf-700 underline"
                            href={safeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <ExternalLink size={14} aria-hidden="true" />
                            {item.url}
                          </a>
                        ) : (
                          <p className="mt-2 break-all text-sm text-muted">{item.url}</p>
                        )}
                      </div>
                      <VisibilityLabel isPublic={normalizeVisibility(item)} />
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setEditor({
                            ...item,
                            id: item.id || item._id,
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
              )
            })}
          </ul>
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
        title={editor?.id ? t('editLink') : t('addLink')}
        labelledBy="social-link-title"
      >
        <LinkForm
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
