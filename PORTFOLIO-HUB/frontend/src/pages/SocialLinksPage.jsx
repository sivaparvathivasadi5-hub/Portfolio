import { useEffect, useState } from 'react'
import { ExternalLink, Github, Linkedin, Link2, Pencil, Plus, Trash2, X } from 'lucide-react'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import Input from '../components/Input.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import '../styles/user.css'
import { useTranslation } from 'react-i18next'

const emptyForm = { type: 'github', label: '', url: '' }
const IconFor = { github: Github, linkedin: Linkedin, website: Link2, other: ExternalLink }

function validateDomain(type, value, t) {
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) return t('validation:chooseDomain')
    const host = url.hostname.toLowerCase()
    if (type === 'github' && host !== 'github.com' && !host.endsWith('.github.com')) return t('validation:githubDomain')
    if (type === 'linkedin' && host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) return t('validation:linkedinDomain')
    return ''
  } catch { return t('validation:completeUrl') }
}

export default function SocialLinksPage() {
  const { t } = useTranslation(['user', 'common', 'validation', 'notifications'])
  const typeLabels = { github: 'GitHub', linkedin: 'LinkedIn', website: t('user:personalWebsite'), other: t('user:other') }
  const [links, setLinks] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [message, setMessage] = useState('')
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(emptyForm); const [saving, setSaving] = useState(false); const [formError, setFormError] = useState(''); const [confirmation, setConfirmation] = useState(null)
  async function load() { setLoading(true); setError(''); try { const { data } = await api.get('/me/social-links'); setLinks(data.data.socialLinks) } catch (e) { setError(e.response?.data?.error?.message || t('user:socialLoadError')) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  function openCreate() { setEditing(null); setForm(emptyForm); setFormError(''); setOpen(true) }
  function openEdit(link) { setEditing(link); setForm({ type: link.type, label: link.label || '', url: link.url }); setFormError(''); setOpen(true) }
  async function submit(event) { event.preventDefault(); setFormError(''); const domainError = validateDomain(form.type, form.url.trim(), t); if (domainError) { setFormError(domainError); return } if (form.type === 'other' && !form.label.trim()) { setFormError(t('validation:otherLinkLabel')); return } setSaving(true); try { if (editing) await api.patch(`/me/social-links/${editing._id}`, form); else await api.post('/me/social-links', form); setOpen(false); setMessage(editing ? t('notifications:socialUpdated') : t('notifications:socialAdded')); await load() } catch (e) { setFormError(e.response?.data?.error?.message || t('user:socialSaveError')) } finally { setSaving(false) } }
  function remove(link) { setConfirmation({ title: t('user:removeSocialTitle'), message: t('user:removeSocialMessage', { label: link.label || typeLabels[link.type] }), action: async () => { await api.delete(`/me/social-links/${link._id}`); setMessage(t('notifications:socialRemoved')); await load() } }) }
  async function confirmRemove() { const action = confirmation?.action; setConfirmation(null); if (!action) return; try { await action() } catch (e) { setError(e.response?.data?.error?.message || t('user:socialSaveError')) } }

  return <section className="user-page"><div className="user-heading"><div><span className="eyebrow">{t('user:yourOnlinePresence')}</span><h1>{t('user:socialTitle')}</h1><p>{t('user:socialSubtitle')}</p></div><Button onClick={openCreate}><Plus size={17}/> {t('user:addLink')}</Button></div>
    {message && <div className="user-message success" role="status">{message}<button onClick={() => setMessage('')} aria-label="Dismiss"><X size={15}/></button></div>}{error && <div className="user-message error" role="alert">{error}</div>}
    <div className="social-list">{loading ? <LoadingSpinner label={t('common:actions.loading')}/> : links.length === 0 ? <div className="social-empty"><div><Link2/></div><h2>{t('user:socialEmptyTitle')}</h2><p>{t('user:socialEmptyBody')}</p><Button onClick={openCreate}><Plus size={16}/> {t('user:addFirstLink')}</Button></div> : links.map(link => { const Icon = IconFor[link.type] || ExternalLink; return <article className="social-card" key={link._id}><div className={`social-icon ${link.type}`}><Icon size={20}/></div><div className="social-info"><b>{link.label || typeLabels[link.type]}</b><span>{typeLabels[link.type]}</span><a href={link.url} target="_blank" rel="noreferrer">{link.url}<ExternalLink size={13}/></a></div><div className="social-actions"><button onClick={() => openEdit(link)} aria-label={`${t('common:actions.edit')} ${link.label || link.type}`}><Pencil size={16}/></button><button className="remove-link" onClick={() => remove(link)} aria-label={`${t('common:actions.remove')} ${link.label || link.type}`}><Trash2 size={16}/></button></div></article> })}</div>
    {open && <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setOpen(false)}><section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="social-form-heading"><button className="modal-close" onClick={() => setOpen(false)} aria-label={t('common:actions.close')}><X size={18}/></button><span className="eyebrow">{t('user:socialLink')}</span><h2 id="social-form-heading">{editing ? t('common:actions.edit') : t('user:addLink')}</h2><p>{t('user:manualSocialHint')}</p><form onSubmit={submit}><label className="field" htmlFor="social-type"><span>{t('user:linkType')}</span><select id="social-type" value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}>{Object.entries(typeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><Input id="social-label" label={form.type === 'other' ? t('user:label') : t('user:displayLabelOptional')} required={form.type === 'other'} placeholder={form.type === 'other' ? t('user:otherLabelHint') : typeLabels[form.type]} value={form.label} onChange={event => setForm({ ...form, label: event.target.value })}/><Input id="social-url" label={t('user:url')} type="url" required placeholder={form.type === 'github' ? 'https://github.com/username' : form.type === 'linkedin' ? 'https://www.linkedin.com/in/username' : 'https://example.com'} value={form.url} onChange={event => setForm({ ...form, url: event.target.value })}/>{formError && <div className="form-error" role="alert">{formError}</div>}<div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t('common:actions.cancel')}</Button><Button type="submit" disabled={saving}>{saving ? t('common:actions.loading') : editing ? t('common:actions.saveChanges') : t('user:addLink')}</Button></div></form></section></div>}
    <ConfirmationDialog open={Boolean(confirmation)} title={confirmation?.title} message={confirmation?.message} onCancel={() => setConfirmation(null)} onConfirm={confirmRemove}/>
  </section>
}
