import { useCallback, useEffect, useMemo, useState } from 'react'
import { Search, Plus, Eye, Pencil, MoreHorizontal, ChevronLeft, ChevronRight, Copy, X } from 'lucide-react'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import Input from '../components/Input.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import '../styles/admin.css'
import { formatDate } from '../utils/formatDate.js'

const emptyForm = { name: '', email: '', username: '' }
const displayDate = value => value ? formatDate(value) : 'Never'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]); const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 })
  const [page, setPage] = useState(1); const [search, setSearch] = useState(''); const [query, setQuery] = useState(''); const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [refresh, setRefresh] = useState(0)
  const [formOpen, setFormOpen] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(emptyForm); const [formError, setFormError] = useState(''); const [saving, setSaving] = useState(false)
  const [detail, setDetail] = useState(null); const [detailLoading, setDetailLoading] = useState(false); const [temporaryPassword, setTemporaryPassword] = useState('')
  const [confirmation, setConfirmation] = useState(null)

  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 300); return () => clearTimeout(timer) }, [search])
  const params = useMemo(() => ({ page, limit: 10, ...(query && { search: query }), ...(status && { status }) }), [page, query, status])
  const loadUsers = useCallback(async () => { setLoading(true); setError(''); try { const { data } = await api.get('/admin/users', { params }); setUsers(data.data.users); setPagination(data.data.pagination) } catch (e) { setError(e.response?.data?.error?.message || 'Could not load users.') } finally { setLoading(false) } }, [params])
  useEffect(() => { loadUsers() }, [loadUsers, refresh])

  function openCreate() { setEditing(null); setForm(emptyForm); setFormError(''); setFormOpen(true) }
  function openEdit(user) { setEditing(user); setForm({ name: user.name, email: user.email, username: user.username }); setFormError(''); setFormOpen(true) }
  async function saveUser(event) {
    event.preventDefault(); setFormError('')
    if (form.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(form.email) || !/^[a-zA-Z0-9_]{3,30}$/.test(form.username)) { setFormError('Check the name, email, and username. Usernames use 3–30 letters, numbers, or underscores.'); return }
    setSaving(true)
    try {
      if (editing) { await api.patch(`/admin/users/${editing._id}`, form); setNotice('User details updated.') }
      else { const { data } = await api.post('/admin/users', form); setTemporaryPassword(data.data.temporaryPassword); setNotice('User created. Copy the temporary password now; it will not be shown again.') }
      setFormOpen(false); setRefresh(value => value + 1)
    } catch (e) { setFormError(e.response?.data?.error?.message || 'Could not save this user.') }
    finally { setSaving(false) }
  }
  async function viewUser(user) { setDetailLoading(true); setDetail({ user }); try { const { data } = await api.get(`/admin/users/${user._id}`); setDetail(data.data) } catch (e) { setNotice(e.response?.data?.error?.message || 'Could not load user details.') } finally { setDetailLoading(false) } }
  function confirm(action, title, message) { setConfirmation({ action, title, message }) }
  async function runConfirmation() {
    const current = confirmation; setConfirmation(null); if (!current) return
    try { const result = await current.action(); if (result?.temporaryPassword) { setTemporaryPassword(result.temporaryPassword); setNotice('Temporary password generated. Copy it now; it will not be shown again.') } else { setNotice(result?.message || 'User updated.'); setRefresh(value => value + 1) } }
    catch (e) { setNotice(e.response?.data?.error?.message || 'The requested user action failed.') }
  }
  function changeStatus(user, nextStatus) { const label = nextStatus === 'active' ? 'activate' : nextStatus === 'inactive' ? 'deactivate' : 'suspend'; const past = nextStatus === 'active' ? 'activated' : nextStatus === 'inactive' ? 'deactivated' : 'suspended'; confirm(async () => { const { data } = await api.patch(`/admin/users/${user._id}/status`, { status: nextStatus }); return { message: `${data.data.user.name} ${past}.` } }, `${label[0].toUpperCase()}${label.slice(1)} account?`, `${user.name} will ${nextStatus === 'active' ? 'be able to sign in' : 'lose access to their account'} ${nextStatus === 'suspended' ? 'until reactivated' : ''}.`) }
  function deleteUser(user) { confirm(async () => { const { data } = await api.delete(`/admin/users/${user._id}`); return { message: data.message } }, 'Delete this user?', `${user.name} will be soft-deleted and can no longer sign in. Existing portfolio records are retained.`) }
  function resetPassword(user) { confirm(async () => { const { data } = await api.post(`/admin/users/${user._id}/reset-password`); return { temporaryPassword: data.data.temporaryPassword } }, 'Reset this password?', `A new temporary password will replace the current password for ${user.name}.`) }

  return <section className="admin-page"><div className="admin-page-heading"><div><span className="eyebrow">ACCOUNT MANAGEMENT</span><h1>Users</h1><p>Manage user accounts and access to Portfolio Hub.</p></div><Button onClick={openCreate}><Plus size={17}/> Add user</Button></div>
    {notice && <div className="admin-notice" role="status">{notice}<button aria-label="Dismiss message" onClick={() => setNotice('')}><X size={16}/></button></div>}
    <div className="user-toolbar"><label className="user-search"><Search size={18}/><input aria-label="Search by name or email" placeholder="Search name or email" value={search} onChange={event => setSearch(event.target.value)}/></label><select aria-label="Filter by status" value={status} onChange={event => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select><span className="results-count">{pagination.total} {pagination.total === 1 ? 'user' : 'users'}</span></div>
    <div className="users-table-wrap">{loading ? <LoadingSpinner label="Loading users"/> : error ? <div className="admin-error" role="alert">{error} <button onClick={loadUsers}>Try again</button></div> : users.length === 0 ? <div className="empty-users"><strong>No users found</strong><span>Try changing the search or status filter.</span></div> : <table className="users-table"><thead><tr><th>User</th><th>Username</th><th>Status</th><th>Last login</th><th>Joined</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{users.map(user => <tr key={user._id}><td><div className="user-cell"><span className="user-initials">{user.name.split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase()}</span><span><b>{user.name}</b><small>{user.email}</small></span></div></td><td>@{user.username}</td><td><span className={`status-pill ${user.status}`}>{user.status}</span></td><td>{displayDate(user.lastLoginAt)}</td><td>{displayDate(user.createdAt)}</td><td><details className="user-actions"><summary aria-label={`Actions for ${user.name}`}><MoreHorizontal size={19}/></summary><div className="user-actions-menu"><button onClick={() => viewUser(user)}><Eye size={15}/> View details</button><button onClick={() => openEdit(user)}><Pencil size={15}/> Edit</button>{user.status === 'active' ? <><button onClick={() => changeStatus(user, 'inactive')}>Deactivate</button><button onClick={() => changeStatus(user, 'suspended')}>Suspend</button></> : <button onClick={() => changeStatus(user, 'active')}>Activate</button>}<button onClick={() => resetPassword(user)}>Reset password</button><button className="danger-text" onClick={() => deleteUser(user)}>Delete</button></div></details></td></tr>)}</tbody></table>}</div>
    {!loading && pagination.totalPages > 0 && <div className="pagination"><span>Page {pagination.page} of {pagination.totalPages}</span><div><Button variant="secondary" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={17}/> Previous</Button><Button variant="secondary" aria-label="Next page" disabled={page >= pagination.totalPages} onClick={() => setPage(value => value + 1)}>Next <ChevronRight size={17}/></Button></div></div>}

    {formOpen && <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setFormOpen(false)}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="user-form-title"><button className="modal-close" onClick={() => setFormOpen(false)} aria-label="Close"><X size={18}/></button><span className="eyebrow">{editing ? 'EDIT ACCOUNT' : 'NEW ACCOUNT'}</span><h2 id="user-form-title">{editing ? 'Update user' : 'Create a user'}</h2><p>{editing ? 'Update this user’s basic account details.' : 'A user profile and draft portfolio will be created automatically.'}</p><form onSubmit={saveUser}><Input id="user-name" label="Full name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })}/><Input id="user-email" label="Email address" type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })}/><Input id="user-username" label="Username" value={form.username} onChange={event => setForm({ ...form, username: event.target.value })}/>{formError && <div className="form-error" role="alert">{formError}</div>}<div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Create user'}</Button></div></form></section></div>}
    {detail && <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setDetail(null)}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="user-detail-title"><button className="modal-close" onClick={() => setDetail(null)} aria-label="Close"><X size={18}/></button><span className="eyebrow">USER DETAILS</span><h2 id="user-detail-title">{detail.user.name}</h2>{detailLoading ? <LoadingSpinner label="Loading user details"/> : <div className="detail-list"><div><span>Email</span><b>{detail.user.email}</b></div><div><span>Username</span><b>@{detail.user.username}</b></div><div><span>Status</span><b className={`status-pill ${detail.user.status}`}>{detail.user.status}</b></div><div><span>Preferred language</span><b>{detail.user.preferredLanguage}</b></div><div><span>Profile</span><b>{detail.profile?.headline || detail.profile?.fullName || 'Not completed'}</b></div><div><span>Portfolio</span><b>{detail.portfolio?.status || 'Not created'}</b></div><div><span>Joined</span><b>{displayDate(detail.user.createdAt)}</b></div></div>}</section></div>}
    {temporaryPassword && <div className="modal-backdrop"><section className="admin-modal password-modal" role="dialog" aria-modal="true" aria-labelledby="temp-password-title"><span className="eyebrow">SHOW ONCE</span><h2 id="temp-password-title">Temporary password</h2><p>Copy this password and share it securely. It cannot be retrieved after you close this window.</p><code>{temporaryPassword}</code><div className="modal-actions"><Button variant="secondary" onClick={() => navigator.clipboard?.writeText(temporaryPassword)}><Copy size={16}/> Copy password</Button><Button onClick={() => setTemporaryPassword('')}>Done</Button></div></section></div>}
    <ConfirmationDialog open={Boolean(confirmation)} title={confirmation?.title} message={confirmation?.message} onCancel={() => setConfirmation(null)} onConfirm={runConfirmation}/>
  </section>
}
