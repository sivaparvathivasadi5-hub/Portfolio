import { useCallback, useEffect, useMemo, useState } from 'react'
import { Award, BriefcaseBusiness, GraduationCap, Plus, Pencil, Trash2, X, ExternalLink, FileBadge } from 'lucide-react'
import { useParams } from 'react-router-dom'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import Input from '../components/Input.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import { releaseImagePreview, validateCertificateFile } from '../services/uploadService.js'
import '../styles/user.css'
import '../styles/entries.css'
import { formatDate } from '../utils/formatDate.js'

const dateValue = value => value ? formatDate(value) : ''
const definitions = {
  certificates: { title: 'Certificates', subtitle: 'Keep your credentials and professional achievements in one place.', singular: 'certificate', endpoint: '/me/certificates', icon: Award, fields: [
    { name: 'title', label: 'Certificate title', required: true, maxLength: 180 }, { name: 'issuer', label: 'Issuer', required: true, maxLength: 160 }, { name: 'issueDate', label: 'Issue date', type: 'date' }, { name: 'credentialUrl', label: 'Credential URL', type: 'url', placeholder: 'https://example.com/credential' },
  ] },
  education: { title: 'Education', subtitle: 'Add your education history and current studies.', singular: 'education record', endpoint: '/me/education', icon: GraduationCap, fields: [
    { name: 'institution', label: 'Institution', required: true, maxLength: 180 }, { name: 'qualification', label: 'Qualification', required: true, maxLength: 160 }, { name: 'fieldOfStudy', label: 'Field of study', maxLength: 160 }, { name: 'startDate', label: 'Start date', type: 'date', required: true }, { name: 'endDate', label: 'End date', type: 'date' }, { name: 'currentlyStudying', label: 'I currently study here', type: 'checkbox' }, { name: 'description', label: 'Description', type: 'textarea', maxLength: 3000 },
  ] },
  experience: { title: 'Experience', subtitle: 'Share your work history and what you are doing now.', singular: 'experience record', endpoint: '/me/experiences', icon: BriefcaseBusiness, fields: [
    { name: 'organization', label: 'Organization', required: true, maxLength: 180 }, { name: 'role', label: 'Job role', required: true, maxLength: 160 }, { name: 'employmentType', label: 'Employment type', type: 'select', options: [['full-time', 'Full-time'], ['part-time', 'Part-time'], ['contract', 'Contract'], ['internship', 'Internship'], ['freelance', 'Freelance'], ['temporary', 'Temporary'], ['other', 'Other']] }, { name: 'startDate', label: 'Start date', type: 'date', required: true }, { name: 'endDate', label: 'End date', type: 'date' }, { name: 'currentlyWorking', label: 'I currently work here', type: 'checkbox' }, { name: 'description', label: 'Description', type: 'textarea', maxLength: 4000 },
  ] },
}

function newValues(kind) {
  if (kind === 'certificates') return { title: '', issuer: '', issueDate: '', credentialUrl: '', fileUrl: '' }
  if (kind === 'education') return { institution: '', qualification: '', fieldOfStudy: '', startDate: '', endDate: '', currentlyStudying: false, description: '' }
  return { organization: '', role: '', employmentType: 'full-time', startDate: '', endDate: '', currentlyWorking: false, description: '' }
}

function getDateText(kind, entry) {
  if (kind === 'certificates') return entry.issueDate ? `Issued ${dateValue(entry.issueDate)}` : 'Issue date not provided'
  const start = dateValue(entry.startDate) || 'Start date not provided'
  const current = kind === 'education' ? entry.currentlyStudying : entry.currentlyWorking
  return `${start} — ${current ? (kind === 'education' ? 'Currently studying' : 'Currently working') : dateValue(entry.endDate) || 'End date not provided'}`
}

export default function PortfolioEntriesPage({ kind: routeKind }) {
  const params = useParams()
  const kind = routeKind || params.module
  const config = definitions[kind]
  const [entries, setEntries] = useState([]); const [pagination, setPagination] = useState({ page: 1, totalPages: 0, total: 0 }); const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [refresh, setRefresh] = useState(0)
  const [open, setOpen] = useState(false); const [editing, setEditing] = useState(null); const [form, setForm] = useState(() => newValues(kind)); const [fileInfo, setFileInfo] = useState(null); const [filePreview, setFilePreview] = useState(''); const [removeFile, setRemoveFile] = useState(false)
  const [formError, setFormError] = useState(''); const [saving, setSaving] = useState(false); const [confirmation, setConfirmation] = useState(null)
  const PAGE_SIZE = 9
  const apiParams = useMemo(() => ({ page, limit: PAGE_SIZE }), [page])
  const load = useCallback(async () => { setLoading(true); setError(''); try { const { data } = await api.get(config.endpoint, { params: apiParams }); setEntries(data.data[kind]); setPagination(data.data.pagination) } catch (e) { setError(e.response?.data?.error?.message || `Could not load ${config.title.toLowerCase()}.`) } finally { setLoading(false) } }, [apiParams, config.endpoint, config.title, kind])
  useEffect(() => { load() }, [load, refresh])
  useEffect(() => () => releaseImagePreview(filePreview), [filePreview])
  if (!config) return <div className="user-page"><h1>Module not found</h1></div>

  function clearPreview() { releaseImagePreview(filePreview); setFilePreview('') }
  function openForm(entry = null) {
    clearPreview(); setEditing(entry); setRemoveFile(false); setFormError('')
    if (!entry) { setForm(newValues(kind)); setFileInfo(null) }
    else {
      const values = newValues(kind)
      for (const field of config.fields) {
        if (field.name === 'fileUrl') values.fileUrl = entry.file?.url || ''
        else if (field.type === 'date') values[field.name] = entry[field.name] ? entry[field.name].slice(0, 10) : ''
        else values[field.name] = entry[field.name] ?? values[field.name]
      }
      setForm(values)
      setFileInfo(entry.file?.originalName ? { name: entry.file.originalName, size: entry.file.size, mimeType: entry.file.mimeType, persisted: true } : null)
    }
    setOpen(true)
  }
  function setField(name, value) { setForm(previous => ({ ...previous, [name]: value })) }
  function pickCertificateFile(event) {
    const file = event.target.files?.[0]; if (!file) return
    try { const checked = validateCertificateFile(file); clearPreview(); setFilePreview(checked.previewUrl); setFileInfo({ name: checked.name, size: checked.size, mimeType: checked.mimeType, local: true, file }); setRemoveFile(false); setFormError('') }
    catch (e) { setFormError(e.message); event.target.value = '' }
  }
  async function submit(event) {
    event.preventDefault(); setFormError('')
    if ((kind === 'education' || kind === 'experience') && !form[kind === 'education' ? 'currentlyStudying' : 'currentlyWorking'] && form.startDate && form.endDate && form.endDate < form.startDate) { setFormError('End date cannot be before start date.'); return }
    if (kind === 'experience' && !form.currentlyWorking && !form.endDate) { setFormError('Add an end date or select currently working.'); return }
    if (kind === 'education' && !form.currentlyStudying && !form.endDate) { setFormError('Add an end date or select currently studying.'); return }
    const payload = {}
    for (const field of config.fields) if (form[field.name] !== undefined) payload[field.name] = form[field.name]
    if (kind === 'education' && form.currentlyStudying) payload.endDate = null
    if (kind === 'experience' && form.currentlyWorking) payload.endDate = null
    if (kind === 'certificates') {
      if (removeFile) payload.removeFile = true
    }
    setSaving(true)
    try {
      const response = editing ? await api.patch(`${config.endpoint}/${editing._id}`, payload) : await api.post(config.endpoint, payload)
      if (kind === 'certificates' && fileInfo?.local && fileInfo.file) { const certificateId = editing?._id || response.data.data.certificate._id; const body = new FormData(); body.append('file', fileInfo.file); await api.post(`${config.endpoint}/${certificateId}/file`, body, { headers: { 'Content-Type': 'multipart/form-data' } }) }
      clearPreview(); setOpen(false); setMessage(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} ${editing ? 'updated' : 'added'}.`); setRefresh(value => value + 1)
    } catch (e) { setFormError(e.response?.data?.error?.message || `Could not save this ${config.singular}.`) }
    finally { setSaving(false) }
  }
  function confirmDelete(entry) { const label = entry.title || entry.institution || entry.organization; setConfirmation({ title: `Delete ${config.singular}?`, message: `“${label}” will be permanently removed.`, action: async () => { await api.delete(`${config.endpoint}/${entry._id}`); setMessage(`${config.singular[0].toUpperCase()}${config.singular.slice(1)} deleted.`); setRefresh(value => value + 1) } }) }
  async function runDelete() { const action = confirmation?.action; setConfirmation(null); try { if (action) await action() } catch (e) { setError(e.response?.data?.error?.message || `Could not delete ${config.singular}.`) } }

  const Icon = config.icon
  return <section className="user-page"><div className="user-heading"><div><span className="eyebrow">YOUR PORTFOLIO</span><h1>My {config.title.toLowerCase()}</h1><p>{config.subtitle}</p></div><Button onClick={() => openForm()}><Plus size={17}/> Add {config.singular}</Button></div>
    {message && <div className="user-message success" role="status">{message}<button onClick={() => setMessage('')} aria-label="Dismiss"><X size={15}/></button></div>}{error && <div className="user-message error" role="alert">{error}</div>}
    {loading ? <LoadingSpinner label={`Loading ${config.title.toLowerCase()}`}/> : entries.length === 0 ? <div className="entry-empty"><div><Icon/></div><h2>{kind === 'education' ? 'Add your learning journey' : kind === 'experience' ? 'Add your work history' : 'Save your achievements'}</h2><p>{kind === 'education' ? 'Show the institutions and qualifications that shaped your path.' : kind === 'experience' ? 'Add roles and organizations to tell the story of your work.' : 'Keep certificates and credentials with the rest of your portfolio.'}</p><Button onClick={() => openForm()}><Plus size={16}/> Add {config.singular}</Button></div> : <div className="entry-list">{entries.map(entry => { const name = entry.title || entry.qualification || entry.role; const organization = entry.issuer || entry.institution || entry.organization; return <article className="entry-card" key={entry._id}><div className="entry-icon"><Icon size={19}/></div><div className="entry-content"><div className="entry-title-row"><div><h2>{name}</h2><b>{organization}</b></div><div className="entry-actions"><button onClick={() => openForm(entry)} aria-label={`Edit ${name}`}><Pencil size={15}/></button><button onClick={() => confirmDelete(entry)} aria-label={`Delete ${name}`}><Trash2 size={15}/></button></div></div>{entry.fieldOfStudy && <span className="entry-field">{entry.fieldOfStudy}</span>}{entry.employmentType && <span className="entry-field">{entry.employmentType.replace('-', ' ')}</span>}<small className="entry-dates">{getDateText(kind, entry)}</small>{entry.description && <p>{entry.description}</p>}{entry.credentialUrl && <a className="entry-external" href={entry.credentialUrl} target="_blank" rel="noreferrer">View credential <ExternalLink size={13}/></a>}{entry.file?.url && <a className="entry-external" href={entry.file.url} target="_blank" rel="noreferrer">{entry.file.originalName || 'Open certificate file'} <ExternalLink size={13}/></a>}{entry.file?.originalName && !entry.file.url && <span className="entry-file-note"><FileBadge size={14}/>{entry.file.originalName} · locally validated; not uploaded</span>}</div></article> })}</div>}
    {!loading && pagination.totalPages > 1 && <div className="projects-pagination"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>← Previous</Button><span>Page {page} of {pagination.totalPages}</span><Button variant="secondary" disabled={page >= pagination.totalPages} onClick={() => setPage(value => value + 1)}>Next →</Button></div>}
    {open && <div className="modal-backdrop" role="presentation" onMouseDown={event => event.target === event.currentTarget && setOpen(false)}><section className="admin-modal entry-modal" role="dialog" aria-modal="true" aria-labelledby="entry-title"><button className="modal-close" onClick={() => setOpen(false)} aria-label="Close"><X size={18}/></button><span className="eyebrow">{config.title.toUpperCase()}</span><h2 id="entry-title">{editing ? `Edit ${config.singular}` : `Add ${config.singular}`}</h2><form onSubmit={submit}>{config.fields.map(field => field.type === 'checkbox' ? <label className="entry-current-toggle" key={field.name}><input type="checkbox" checked={Boolean(form[field.name])} onChange={event => { setField(field.name, event.target.checked); if (event.target.checked) setField('endDate', '') }}/><span>{field.label}</span></label> : field.type === 'textarea' ? <label className="field" key={field.name} htmlFor={`entry-${field.name}`}><span>{field.label}</span><textarea id={`entry-${field.name}`} rows="4" maxLength={field.maxLength} value={form[field.name] || ''} onChange={event => setField(field.name, event.target.value)}/></label> : field.type === 'select' ? <label className="field" key={field.name} htmlFor={`entry-${field.name}`}><span>{field.label}</span><select id={`entry-${field.name}`} value={form[field.name]} onChange={event => setField(field.name, event.target.value)}>{field.options.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label> : <Input key={field.name} id={`entry-${field.name}`} label={field.label} type={field.type || 'text'} required={field.required} maxLength={field.maxLength} placeholder={field.placeholder} value={form[field.name] || ''} disabled={field.name === 'endDate' && Boolean(form.currentlyStudying || form.currentlyWorking)} onChange={event => setField(field.name, event.target.value)}/>)}
      {kind === 'certificates' && <div className="certificate-file-field"><label className="field" htmlFor="certificate-upload"><span>Certificate file (PDF up to 5 MB, images up to 2 MB)</span><input id="certificate-upload" type="file" accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,image/gif" onChange={pickCertificateFile}/></label>{fileInfo && <div className="selected-file"><FileBadge size={16}/><span>{fileInfo.name} · {(fileInfo.size / 1024 / 1024).toFixed(2)} MB</span><button type="button" onClick={() => { clearPreview(); setFileInfo(null); setRemoveFile(true); setForm({ ...form, fileUrl: '' }) }} aria-label="Remove file"><X size={15}/></button></div>}{filePreview && fileInfo?.mimeType?.startsWith('image/') && <img className="certificate-preview" src={filePreview} alt="Certificate preview"/>}<small className="upload-note">Upload progress is available after you save the certificate details.</small></div>}
      {formError && <div className="form-error" role="alert">{formError}</div>}<div className="modal-actions"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : `Add ${config.singular}`}</Button></div></form></section></div>}
    <ConfirmationDialog open={Boolean(confirmation)} title={confirmation?.title} message={confirmation?.message} onCancel={() => setConfirmation(null)} onConfirm={runDelete}/>
  </section>
}
