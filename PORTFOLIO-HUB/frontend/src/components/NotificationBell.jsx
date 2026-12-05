import { useCallback, useEffect, useState } from 'react'
import { Bell, CheckCheck, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import api from '../services/api.js'
import '../styles/notifications.css'

export default function NotificationBell() {
  const { t, i18n } = useTranslation(['notifications', 'common'])
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [unread, setUnread] = useState(0)
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState('')
  const load = useCallback(async (targetPage = 1) => {
    try { const { data } = await api.get('/notifications', { params: { page: targetPage, limit: 5 } }); setItems(data.data.notifications); setUnread(data.data.unreadCount); setPage(data.data.pagination.page); setPages(Math.max(1, data.data.pagination.totalPages)) ; setError('') }
    catch { setError(t('loadFailed')) }
  }, [t])
  useEffect(() => { load(1) }, [load, i18n.resolvedLanguage])
  async function markRead(id) { try { await api.patch(`/notifications/${id}/read`); await load(page) } catch { setError(t('updateFailed')) } }
  async function markAllRead() { try { await api.patch('/notifications/read-all'); await load(1) } catch { setError(t('updateFailed')) } }
  return <div className="notification-bell-wrap">
    <button className="notification-bell" type="button" onClick={() => { setOpen(value => !value); if (!open) load(1) }} aria-label={t('bellLabel', { count: unread })} aria-expanded={open} aria-haspopup="dialog"><Bell size={18}/>{unread > 0 && <span className="notification-count">{unread > 99 ? '99+' : unread}</span>}</button>
    {open && <section className="notification-popover" role="dialog" aria-label={t('panelTitle')}><header><div><b>{t('panelTitle')}</b><small>{t('unreadCount', { count: unread })}</small></div><div className="notification-popover-actions"><button type="button" onClick={markAllRead} disabled={!unread} aria-label={t('markAllRead')} title={t('markAllRead')}><CheckCheck size={16}/></button><button type="button" onClick={() => setOpen(false)} aria-label={t('close')}><X size={16}/></button></div></header>
      {error && <p className="notification-error" role="alert">{error}</p>}
      {!items.length && !error ? <div className="notification-empty">{t('empty')}</div> : <ul>{items.map(item => { const title = t(item.title, { ...item.data, defaultValue: item.title }); const message = t(item.message, { ...item.data, defaultValue: item.message }); const detail = item.type === 'portfolio.rejected' ? item.data?.feedback : item.type === 'portfolio.submitted' ? `${item.data?.ownerName || ''} (@${item.data?.username || ''})` : message !== title ? message : ''; return <li key={item._id} className={item.readAt ? 'is-read' : 'is-unread'}><button type="button" onClick={() => !item.readAt && markRead(item._id)} disabled={Boolean(item.readAt)}><span className="notification-item-title">{title}</span>{detail&&<span className="notification-item-message">{detail}</span>}<time dateTime={item.createdAt}>{new Intl.DateTimeFormat(i18n.resolvedLanguage === 'te' ? 'te-IN' : i18n.resolvedLanguage === 'hi' ? 'hi-IN' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(item.createdAt))}</time></button></li>})}</ul>}
      <footer><span>{t('pageOf', { page, pages })}</span><div><button type="button" disabled={page <= 1} onClick={() => load(page - 1)} aria-label={t('common:actions.previous')}><ChevronLeft size={16}/></button><button type="button" disabled={page >= pages} onClick={() => load(page + 1)} aria-label={t('common:actions.next')}><ChevronRight size={16}/></button></div></footer>
    </section>}
  </div>
}
