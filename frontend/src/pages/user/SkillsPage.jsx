import React, { useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from 'lucide-react'
import {
  Badge,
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
  useReorderSkills,
  useUpdatePortfolioItem,
} from '@/hooks/usePortfolioData.js'
import { skillSchema, normalizeVisibility } from '@/utils/validators/portfolio.js'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'
import { PortfolioLoadError, VisibilityLabel } from './UserStates.jsx'

const PAGE_SIZE = 30
const defaultSkill = {
  name: '',
  category: 'technical',
  proficiency: 'intermediate',
  isPublic: false,
}

function SkillForm({ item, onSave, onClose, onDirtyChange, busy }) {
  const { t } = useTranslation('user')
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(skillSchema), defaultValues: item || defaultSkill })
  useUnsavedChangesWarning(isDirty, t('discardChangesConfirm'))
  React.useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])
  const save = async (values) => {
    try {
      await onSave(values)
    } catch (error) {
      if (error.fieldErrors?.name) setError('name', { message: t('serverFieldError') })
      setError('root.server', { message: t('skillSaveError') })
    }
  }
  const close = () => {
    if (isDirty && !window.confirm(t('discardChangesConfirm'))) return
    onClose()
  }
  return (
    <form className="grid gap-4" onSubmit={handleSubmit(save)} noValidate>
      <Input
        label={t('skillName')}
        maxLength={80}
        {...register('name')}
        error={errors.name?.message}
      />
      <Select label={t('category')} {...register('category')}>
        <option value="technical">{t('categoryTechnical')}</option>
        <option value="design">{t('categoryDesign')}</option>
        <option value="leadership">{t('categoryLeadership')}</option>
        <option value="communication">{t('categoryCommunication')}</option>
        <option value="other">{t('categoryOther')}</option>
      </Select>
      <Select label={t('proficiency')} {...register('proficiency')}>
        <option value="beginner">{t('beginner')}</option>
        <option value="intermediate">{t('intermediate')}</option>
        <option value="advanced">{t('advanced')}</option>
        <option value="expert">{t('expert')}</option>
      </Select>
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

export default function SkillsPage() {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const [page, setPage] = useState(1)
  const [editor, setEditor] = useState(null)
  const [editorDirty, setEditorDirty] = useState(false)
  const [deleteItem, setDeleteItem] = useState(null)
  const [dragId, setDragId] = useState(null)
  const query = usePortfolioItems('skills', { page, pageSize: PAGE_SIZE, sort: 'order:asc' })
  const createMutation = useCreatePortfolioItem('skills')
  const updateMutation = useUpdatePortfolioItem('skills')
  const deleteMutation = useDeletePortfolioItem('skills')
  const reorderMutation = useReorderSkills()
  const ordered = useMemo(
    () =>
      [...(query.data?.items || [])].sort(
        (left, right) => Number(left.order || 0) - Number(right.order || 0),
      ),
    [query.data?.items],
  )
  const closeEditor = () => {
    if (editorDirty && !window.confirm(t('discardChangesConfirm'))) return
    setEditorDirty(false)
    setEditor(null)
  }

  const save = async (values) => {
    if (editor?.id) await updateMutation.mutateAsync({ id: editor.id, payload: values })
    else await createMutation.mutateAsync({ ...values, order: query.data?.total || 0 })
    setEditorDirty(false)
    setEditor(null)
    showToast({ title: t('skillSaved'), tone: 'success' })
  }
  const remove = async () => {
    try {
      await deleteMutation.mutateAsync(deleteItem.id || deleteItem._id)
      setDeleteItem(null)
      showToast({ title: t('skillDeleted'), tone: 'success' })
    } catch {
      showToast({ title: t('skillDeleteError'), tone: 'error' })
    }
  }
  const toggle = async (item) => {
    try {
      await updateMutation.mutateAsync({
        id: item.id || item._id,
        payload: { isPublic: !normalizeVisibility(item) },
      })
    } catch {
      showToast({ title: t('skillSaveError'), tone: 'error' })
    }
  }
  const move = async (item, offset) => {
    const index = ordered.findIndex(
      (skill) => String(skill.id || skill._id) === String(item.id || item._id),
    )
    const target = index + offset
    if (target < 0 || target >= ordered.length) return
    const changed = [...ordered]
    ;[changed[index], changed[target]] = [changed[target], changed[index]]
    try {
      await reorderMutation.mutateAsync({ items: changed, startOrder: (page - 1) * PAGE_SIZE })
    } catch {
      showToast({ title: t('reorderError'), tone: 'error' })
    }
  }
  const dropOn = async (target) => {
    if (!dragId || dragId === String(target.id || target._id)) return
    const from = ordered.findIndex((item) => String(item.id || item._id) === dragId)
    const to = ordered.findIndex(
      (item) => String(item.id || item._id) === String(target.id || target._id),
    )
    if (from < 0 || to < 0) return
    const changed = [...ordered]
    const [picked] = changed.splice(from, 1)
    changed.splice(to, 0, picked)
    try {
      await reorderMutation.mutateAsync({ items: changed, startOrder: (page - 1) * PAGE_SIZE })
    } catch {
      showToast({ title: t('reorderError'), tone: 'error' })
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('profile')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            {t('skillsTitle')}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('skillsDescription')}</p>
        </div>
        <Button onClick={() => setEditor({})}>
          <Plus size={17} />
          {t('addSkill')}
        </Button>
      </header>
      {query.isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <PortfolioLoadError onRetry={() => query.refetch()} />
      ) : ordered.length === 0 ? (
        <EmptyState
          title={t('skillEmptyTitle')}
          description={t('skillEmptyDescription')}
          action={
            <Button onClick={() => setEditor({})}>
              <Plus size={16} />
              {t('addSkill')}
            </Button>
          }
        />
      ) : (
        <>
          <ul className="grid gap-3 sm:grid-cols-2" aria-label={t('skillsTitle')}>
            {ordered.map((item, index) => (
              <li
                key={item.id || item._id}
                draggable
                onDragStart={() => setDragId(String(item.id || item._id))}
                onDragEnd={() => setDragId(null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  void dropOn(item)
                }}
                className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:bg-[#202923]"
              >
                <div className="flex items-start gap-3">
                  <GripVertical size={17} className="mt-1 shrink-0 text-muted" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h2 className="break-words font-semibold">{item.name}</h2>
                      <VisibilityLabel isPublic={normalizeVisibility(item)} />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Badge>
                        {t(
                          `category${String(item.category || 'other')
                            .charAt(0)
                            .toUpperCase()}${String(item.category || 'other').slice(1)}`,
                          { defaultValue: t('categoryOther') },
                        )}
                      </Badge>
                      <Badge>{t(String(item.proficiency || 'intermediate'))}</Badge>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        className="min-h-9 px-3"
                        onClick={() => setEditor({ ...item, id: item.id || item._id })}
                      >
                        {t('edit')}
                      </Button>
                      <Button
                        variant="secondary"
                        className="min-h-9 px-3"
                        onClick={() => void toggle(item)}
                        disabled={updateMutation.isPending}
                      >
                        {normalizeVisibility(item) ? t('hidePublic') : t('showPublic')}
                      </Button>
                      <Button
                        variant="ghost"
                        className="min-h-9 px-2"
                        aria-label={t('moveUp', { item: item.name })}
                        onClick={() => void move(item, -1)}
                        disabled={index === 0 || reorderMutation.isPending}
                      >
                        <ArrowUp size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        className="min-h-9 px-2"
                        aria-label={t('moveDown', { item: item.name })}
                        onClick={() => void move(item, 1)}
                        disabled={index === ordered.length - 1 || reorderMutation.isPending}
                      >
                        <ArrowDown size={16} />
                      </Button>
                      <Button
                        variant="ghost"
                        className="min-h-9 px-2"
                        aria-label={t('delete')}
                        onClick={() => setDeleteItem(item)}
                      >
                        <Trash2 size={16} />
                      </Button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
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
        title={editor?.id ? t('editSkill') : t('addSkill')}
        labelledBy="skill-editor-title"
      >
        <SkillForm
          key={editor?.id || 'new'}
          item={editor?.id ? { ...editor, isPublic: normalizeVisibility(editor) } : undefined}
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
