import React from 'react'
import { useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Plus, UserRoundPen } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  Table,
  Textarea,
  useToast,
} from '@/components/ui/index.js'
import {
  useAdminUsers,
  useCreateAdminUser,
  useUpdateAdminUser,
  useUpdateAdminUserStatus,
} from '@/hooks/useAdminData.js'
import { adminUserSchema, statusReasonSchema } from '@/utils/validators/admin.js'
import { formatDate, formatNumber } from '@/utils/formatters.js'
import { AdminLoadError, StatusBadge } from './AdminStates.jsx'
import { useUnsavedChangesWarning } from '@/hooks/useUnsavedChangesWarning.js'

const PAGE_SIZE = 8

function UserFields({ register, errors, t, includeRole = false }) {
  return (
    <div className="grid gap-4">
      <Input
        label={t('name')}
        autoComplete="name"
        {...register('name')}
        error={errors.name?.message}
      />
      <Input
        label={t('email')}
        type="email"
        autoComplete="email"
        {...register('email')}
        error={errors.email?.message}
      />
      {includeRole && (
        <p className="rounded-xl bg-canvas px-3 py-2 text-sm text-muted">
          {t('role')}: {t('user')}
        </p>
      )}
      {errors.root?.server && (
        <p role="alert" className="text-sm text-red-700">
          {errors.root.server.message}
        </p>
      )}
    </div>
  )
}

function CreateUserForm({ onClose, onCreate, onDirtyChange, busy }) {
  const { t } = useTranslation('admin')
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(adminUserSchema),
    defaultValues: { name: '', email: '' },
  })
  useUnsavedChangesWarning(isDirty)
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange])
  const close = () => {
    if (isDirty && !window.confirm(t('discardChangesConfirm'))) return
    onClose()
  }
  const submit = async (values) => {
    try {
      await onCreate(values)
    } catch (error) {
      Object.keys(values).forEach((field) => {
        if (error.fieldErrors?.[field]) setError(field, { message: t('serverFieldError') })
      })
      setError('root.server', { message: t('requestFailed') })
    }
  }
  return (
    <form className="grid gap-5" onSubmit={handleSubmit(submit)} noValidate>
      <UserFields register={register} errors={errors} t={t} includeRole />
      <p className="text-xs leading-5 text-muted">{t('inviteNote')}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={close} disabled={busy || isSubmitting}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={busy || isSubmitting}>
          <Plus size={16} />
          {t('createUser')}
        </Button>
      </div>
    </form>
  )
}

function EditUserForm({ user, onClose, onSave, busy }) {
  const { t } = useTranslation('admin')
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(adminUserSchema),
    values: { name: user.name || '', email: user.email || '' },
  })
  useUnsavedChangesWarning(isDirty)
  const close = () => {
    if (isDirty && !window.confirm(t('discardChangesConfirm'))) return
    onClose()
  }
  const submit = async (values) => {
    try {
      await onSave(values)
    } catch (error) {
      Object.keys(values).forEach((field) => {
        if (error.fieldErrors?.[field]) setError(field, { message: t('serverFieldError') })
      })
      setError('root.server', { message: t('requestFailed') })
    }
  }
  return (
    <form className="grid gap-5" onSubmit={handleSubmit(submit)} noValidate>
      <UserFields register={register} errors={errors} t={t} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={close} disabled={busy || isSubmitting}>
          {t('cancel')}
        </Button>
        <Button type="submit" disabled={busy || isSubmitting || !isDirty}>
          {t('saveChanges')}
        </Button>
      </div>
    </form>
  )
}

function UserCard({ user, onEdit, onStatus, t }) {
  const active = String(user.status).toLowerCase() === 'active'
  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-sm dark:bg-[#202923]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="break-words font-semibold">{user.name}</h3>
          <p className="mt-1 break-all text-sm text-muted">{user.email}</p>
        </div>
        <StatusBadge status={user.status} />
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <Badge>{t(String(user.role || 'user').toLowerCase())}</Badge>
        <span className="text-xs text-muted">
          {user.createdAt ? formatDate(user.createdAt, { dateStyle: 'medium' }) : '—'}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => onEdit(user)}>
          <UserRoundPen size={15} />
          {t('edit')}
        </Button>
        <Button variant={active ? 'danger' : 'primary'} onClick={() => onStatus(user)}>
          {active ? t('suspend') : t('activate')}
        </Button>
      </div>
    </article>
  )
}

export default function UsersPage() {
  const { t } = useTranslation('admin')
  const { showToast } = useToast()
  const [searchText, setSearchText] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [role, setRole] = useState('')
  const [sort, setSort] = useState('createdAt:desc')
  const [page, setPage] = useState(1)
  const [createOpen, setCreateOpen] = useState(false)
  const [createDirty, setCreateDirty] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [editingDirty, setEditingDirty] = useState(false)
  const [statusUser, setStatusUser] = useState(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const params = useMemo(
    () => ({
      page,
      pageSize: PAGE_SIZE,
      search: search || undefined,
      status: status || undefined,
      role: role || undefined,
      sort,
    }),
    [page, role, search, sort, status],
  )
  const query = useAdminUsers(params)
  const createMutation = useCreateAdminUser()
  const editMutation = useUpdateAdminUser()
  const statusMutation = useUpdateAdminUserStatus()
  const users = query.data?.items || []
  const closeCreate = () => {
    if (createDirty && !window.confirm(t('discardChangesConfirm'))) return
    setCreateDirty(false)
    setCreateOpen(false)
  }
  const closeEdit = () => {
    if (editingDirty && !window.confirm(t('discardChangesConfirm'))) return
    setEditingDirty(false)
    setEditingUser(null)
  }

  const createUser = async (payload) => {
    await createMutation.mutateAsync(payload)
    setCreateDirty(false)
    setCreateOpen(false)
    showToast({ title: t('userCreated'), tone: 'success' })
  }
  const saveUser = async (payload) => {
    await editMutation.mutateAsync({ id: editingUser.id || editingUser._id, payload })
    setEditingDirty(false)
    setEditingUser(null)
    showToast({ title: t('userUpdated'), tone: 'success' })
  }
  const changeStatus = async () => {
    const checked = statusReasonSchema.safeParse({ reason })
    if (!checked.success) {
      setReasonError(t('reasonRequired'))
      return
    }
    const nextStatus = String(statusUser.status).toLowerCase() === 'active' ? 'suspended' : 'active'
    try {
      await statusMutation.mutateAsync({
        id: statusUser.id || statusUser._id,
        status: nextStatus,
        reason: checked.data.reason,
      })
      setStatusUser(null)
      setReason('')
      setReasonError('')
      showToast({ title: t('statusUpdated'), tone: 'success' })
    } catch {
      setReasonError(t('requestFailed'))
    }
  }

  const columns = [
    {
      key: 'name',
      label: t('name'),
      render: (user) => <span className="font-medium">{user.name}</span>,
    },
    {
      key: 'email',
      label: t('email'),
      render: (user) => <span className="break-all">{user.email}</span>,
    },
    {
      key: 'role',
      label: t('role'),
      render: (user) => <Badge>{t(String(user.role || 'user').toLowerCase())}</Badge>,
    },
    {
      key: 'status',
      label: t('statusLabel'),
      render: (user) => <StatusBadge status={user.status} />,
    },
    {
      key: 'createdAt',
      label: t('createdAt'),
      render: (user) =>
        user.createdAt ? formatDate(user.createdAt, { dateStyle: 'medium' }) : '—',
    },
    {
      key: 'actions',
      label: t('actions'),
      render: (user) => (
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" className="min-h-9 px-3" onClick={() => setEditingUser(user)}>
            {t('edit')}
          </Button>
          <Button
            variant={String(user.status).toLowerCase() === 'active' ? 'danger' : 'primary'}
            className="min-h-9 px-3"
            onClick={() => {
              setStatusUser(user)
              setReason('')
              setReasonError('')
            }}
          >
            {String(user.status).toLowerCase() === 'active' ? t('suspend') : t('activate')}
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-leaf-700">
            {t('adminEyebrow')}
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">{t('usersTitle')}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">{t('usersDescription')}</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={17} />
          {t('inviteUser')}
        </Button>
      </header>

      <Card className="p-4 sm:p-5">
        <form
          className="grid gap-3 md:grid-cols-[minmax(12rem,1fr)_repeat(3,minmax(9rem,auto))_auto] md:items-end"
          onSubmit={(event) => {
            event.preventDefault()
            setPage(1)
            setSearch(searchText.trim())
          }}
        >
          <Input
            label={t('searchUsers')}
            placeholder={t('searchPlaceholder')}
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <Select
            label={t('filterByStatus')}
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('allStatuses')}</option>
            <option value="active">{t('status.active')}</option>
            <option value="inactive">{t('status.inactive')}</option>
            <option value="suspended">{t('status.suspended')}</option>
          </Select>
          <Select
            label={t('filterByRole')}
            value={role}
            onChange={(event) => {
              setRole(event.target.value)
              setPage(1)
            }}
          >
            <option value="">{t('allRoles')}</option>
            <option value="user">{t('user')}</option>
            <option value="admin">{t('adminRole')}</option>
          </Select>
          <Select
            label={t('sortBy')}
            value={sort}
            onChange={(event) => {
              setSort(event.target.value)
              setPage(1)
            }}
          >
            <option value="createdAt:desc">{t('newest')}</option>
            <option value="createdAt:asc">{t('oldest')}</option>
            <option value="name:asc">{t('nameAZ')}</option>
          </Select>
          <Button variant="secondary" type="submit">
            {t('search')}
          </Button>
        </form>
        <p className="mt-4 text-xs text-muted" aria-live="polite">
          {t('resultCount', { count: formatNumber(query.data?.total || 0) })}
        </p>
      </Card>

      {query.isLoading ? (
        <div className="grid gap-3" aria-busy="true">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <AdminLoadError onRetry={() => query.refetch()} />
      ) : users.length === 0 ? (
        <EmptyState title={t('noUsersTitle')} description={t('noUsersDescription')} />
      ) : (
        <>
          <div className="hidden md:block">
            <Table
              caption={t('usersTableCaption')}
              columns={columns}
              rows={users}
              rowKey={(user) => user.id || user._id}
            />
          </div>
          <div className="grid gap-3 md:hidden">
            {users.map((user) => (
              <UserCard
                key={user.id || user._id}
                user={user}
                onEdit={setEditingUser}
                onStatus={(item) => {
                  setStatusUser(item)
                  setReason('')
                  setReasonError('')
                }}
                t={t}
              />
            ))}
          </div>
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
        open={createOpen}
        onClose={closeCreate}
        title={t('createUserTitle')}
        labelledBy="create-user-title"
      >
        <CreateUserForm
          onClose={() => setCreateOpen(false)}
          onCreate={createUser}
          onDirtyChange={setCreateDirty}
          busy={createMutation.isPending}
        />
      </Modal>
      <Drawer
        open={Boolean(editingUser)}
        onClose={closeEdit}
        title={t('editUserTitle')}
        labelledBy="edit-user-title"
      >
        {editingUser && (
          <EditUserForm
            key={editingUser.id || editingUser._id}
            user={editingUser}
            onClose={closeEdit}
            onSave={saveUser}
            busy={editMutation.isPending}
          />
        )}
      </Drawer>
      <ConfirmDialog
        open={Boolean(statusUser)}
        onClose={() => {
          if (statusMutation.isPending) return
          if (reason.trim() && !window.confirm(t('discardChangesConfirm'))) return
          setStatusUser(null)
        }}
        onConfirm={changeStatus}
        title={
          statusUser && String(statusUser.status).toLowerCase() === 'active'
            ? t('suspendUserTitle')
            : t('activateUserTitle')
        }
        message={statusUser ? t('statusConfirmMessage', { name: statusUser.name }) : ''}
        confirmLabel={
          statusMutation.isPending
            ? t('saving')
            : statusUser && String(statusUser.status).toLowerCase() === 'active'
              ? t('confirmSuspend')
              : t('confirmActivate')
        }
        cancelLabel={t('cancel')}
        busy={statusMutation.isPending}
      >
        <div className="mt-4">
          <Textarea
            label={t('reasonLabel')}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value)
              setReasonError('')
            }}
            error={reasonError}
            maxLength={500}
            required
          />
        </div>
      </ConfirmDialog>
    </div>
  )
}
