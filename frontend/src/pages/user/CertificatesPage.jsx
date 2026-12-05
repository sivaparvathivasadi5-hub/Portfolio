import React, { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Skeleton,
  useToast,
} from '@/components/ui/index.js'
import DocumentAccessPreview from '@/components/documents/DocumentAccessPreview.jsx'
import DocumentUpload from '@/components/documents/DocumentUpload.jsx'
import {
  useCreatePortfolioItem,
  useDeletePortfolioItem,
  usePortfolioItems,
  useUpdatePortfolioItem,
} from '@/hooks/usePortfolioData.js'
import { certificateSchema, isSafeHttpUrl } from '@/utils/validators/portfolio.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { formatDate } from '@/utils/formatters.js'
import { getDocumentId } from '@/utils/documents.js'
import { PortfolioLoadError, VisibilityLabel } from './UserStates.jsx'

const emptyCertificate = {
  title: '',
  issuer: '',
  date: '',
  credentialUrl: '',
  documentId: '',
  isPublic: false,
}
const PAGE_SIZE = 8

function CertificateForm({ certificate, onSave, onClose, onDirtyChange, busy }) {
  const { t } = useTranslation(['user', 'validation'])
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({
    resolver: zodResolver(certificateSchema),
    defaultValues: certificate
      ? {
          ...emptyCertificate,
          ...certificate,
          date: certificate.date || certificate.issuedAt || '',
          documentId:
            (typeof certificate.documentId === 'string' && certificate.documentId) ||
            certificate.document?.id ||
            certificate.document?._id ||
            '',
          isPublic: certificate.isPublic === true || certificate.visibility === 'public',
        }
      : emptyCertificate,
  })
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))
  React.useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])
  const save = async (values) => {
    try {
      await onSave(values)
    } catch (error) {
      for (const field of ['title', 'issuer', 'date', 'credentialUrl']) {
        if (error.fieldErrors?.[field]) setError(field, { message: t('serverFieldError') })
      }
    }
  }
  const documentId = watch('documentId')
  const isPublic = watch('isPublic')
  return (
    <form className="grid gap-4" onSubmit={handleSubmit(save)} noValidate>
      <Input
        label={t('certificateTitle')}
        maxLength={160}
        {...register('title')}
        error={errors.title?.message}
      />
      <Input
        label={t('certificateIssuer')}
        maxLength={160}
        {...register('issuer')}
        error={errors.issuer?.message}
      />
      <Input
        label={t('certificateDate')}
        type="date"
        {...register('date')}
        error={errors.date?.message}
      />
      <Input
        label={t('credentialUrl')}
        type="url"
        placeholder={t('urlPlaceholder')}
        {...register('credentialUrl')}
        error={errors.credentialUrl?.message}
      />
      <input type="hidden" {...register('documentId')} />
      <div className="rounded-xl border border-line p-4">
        <p className="mb-3 text-sm font-semibold">{t('certificateFileOptional')}</p>
        <DocumentUpload
          type="certificate"
          onUploaded={(document) => {
            setValue('documentId', getDocumentId(document) || '', {
              shouldDirty: true,
              shouldValidate: true,
            })
          }}
        />
        {documentId && (
          <p className="mt-2 break-all text-xs text-muted">{t('certificateFileAttached')}</p>
        )}
      </div>
      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-leaf-700"
          checked={Boolean(isPublic)}
          onChange={(event) => setValue('isPublic', event.target.checked, { shouldDirty: true })}
        />
        {t('publicItem')}
      </label>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting || busy}>
          {busy ? t('saving') : t('saveCertificate')}
        </Button>
      </div>
    </form>
  )
}

export default function CertificatesPage() {
  const { t } = useTranslation(['user', 'errors'])
  const { showToast } = useToast()
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState(null)
  const [formDirty, setFormDirty] = useState(false)
  const [deleteItem, setDeleteItem] = useState(null)
  const [preview, setPreview] = useState(null)
  const query = usePortfolioItems('certificates', { page, pageSize: PAGE_SIZE })
  const create = useCreatePortfolioItem('certificates')
  const update = useUpdatePortfolioItem('certificates')
  const remove = useDeletePortfolioItem('certificates')
  const items = query.data?.items || []
  const closeEditor = () => {
    if (formDirty && !window.confirm(t('discardChangesConfirm'))) return
    setEditor(null)
    setFormDirty(false)
  }

  const save = async (payload) => {
    try {
      if (editor?.id || editor?._id)
        await update.mutateAsync({ id: editor.id || editor._id, payload })
      else await create.mutateAsync(payload)
      setEditor(null)
      setFormDirty(false)
      showToast({ title: t('certificateSaved'), tone: 'success' })
    } catch (error) {
      if (error.status === 403)
        showToast({ title: t('requestFailed', { ns: 'errors' }), tone: 'error' })
      else if (error.status === 404) showToast({ title: t('certificateNotFound'), tone: 'error' })
      else showToast({ title: t('certificateSaveError'), tone: 'error' })
      throw error
    }
  }

  const deleteCertificate = async () => {
    try {
      await remove.mutateAsync(getDocumentId(deleteItem) || deleteItem.id || deleteItem._id)
      showToast({ title: t('certificateDeleted'), tone: 'success' })
      setDeleteItem(null)
    } catch {
      showToast({ title: t('certificateDeleteError'), tone: 'error' })
    }
  }

  const toggleVisibility = async (certificate) => {
    try {
      await update.mutateAsync({
        id: certificate.id || certificate._id,
        payload: { isPublic: !certificate.isPublic },
      })
      showToast({
        title: t(certificate.isPublic ? 'visibilityPrivate' : 'visibilityPublic'),
        tone: 'success',
      })
    } catch {
      showToast({ title: t('certificateSaveError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('certificates')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {t('certificatesTitle')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            {t('certificatesDescription')}
          </p>
        </div>
        <Button onClick={() => setEditor({})}>{t('addCertificate')}</Button>
      </header>
      {query.isLoading ? (
        <ul className="grid gap-4 md:grid-cols-2" aria-busy="true">
          {[1, 2, 3, 4].map((item) => (
            <li key={item}>
              <Skeleton className="h-48 rounded-2xl" />
            </li>
          ))}
        </ul>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          title={t('certificatesEmptyTitle')}
          description={t('certificatesEmptyDescription')}
          action={<Button onClick={() => setEditor({})}>{t('addCertificate')}</Button>}
        />
      ) : (
        <>
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((certificate) => {
              const documentId =
                certificate.documentId || certificate.document?.id || certificate.document?._id
              return (
                <li key={certificate.id || certificate._id}>
                  <Card className="flex h-full flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-words text-lg font-semibold">{certificate.title}</h2>
                        <p className="mt-1 break-words text-sm text-muted">{certificate.issuer}</p>
                      </div>
                      <VisibilityLabel
                        isPublic={
                          certificate.isPublic === true || certificate.visibility === 'public'
                        }
                      />
                    </div>
                    {certificate.date && (
                      <time className="mt-4 text-sm text-muted" dateTime={certificate.date}>
                        {formatDate(certificate.date, { dateStyle: 'long' })}
                      </time>
                    )}
                    <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-4">
                      {isSafeHttpUrl(certificate.credentialUrl) && (
                        <a
                          className="inline-flex min-h-10 items-center px-3 text-sm font-semibold text-leaf-700 underline"
                          href={isSafeHttpUrl(certificate.credentialUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {t('viewCredential')}
                        </a>
                      )}
                      {documentId && (
                        <Button
                          variant="secondary"
                          onClick={() =>
                            setPreview(
                              certificate.document || {
                                id: documentId,
                                filename: certificate.fileName || t('certificateTitle'),
                                mimeType: certificate.mimeType,
                              },
                            )
                          }
                        >
                          {t('certificateFile')}
                        </Button>
                      )}
                      <Button variant="secondary" onClick={() => setEditor(certificate)}>
                        {t('edit')}
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => void toggleVisibility(certificate)}
                        disabled={update.isPending}
                      >
                        {certificate.isPublic ? t('hidePublic') : t('showPublic')}
                      </Button>
                      <Button variant="danger" onClick={() => setDeleteItem(certificate)}>
                        {t('delete')}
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
        title={editor?.id || editor?._id ? t('editCertificate') : t('addCertificate')}
      >
        {editor && (
          <CertificateForm
            key={editor.id || editor._id || 'new'}
            certificate={editor.id || editor._id ? editor : null}
            onSave={save}
            onClose={closeEditor}
            onDirtyChange={setFormDirty}
            busy={create.isPending || update.isPending}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={Boolean(deleteItem)}
        onClose={() => setDeleteItem(null)}
        onConfirm={() => void deleteCertificate()}
        title={t('confirmDeleteTitle')}
        message={t('confirmDeleteMessage')}
        confirmLabel={t('confirmDelete')}
        cancelLabel={t('cancel')}
        busy={remove.isPending}
      />
      <DocumentAccessPreview
        document={preview}
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
      />
    </div>
  )
}
