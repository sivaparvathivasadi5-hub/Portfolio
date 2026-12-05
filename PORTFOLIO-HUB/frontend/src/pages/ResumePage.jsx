import { useCallback, useEffect, useState } from 'react'
import { Download, FileText, ShieldCheck, Trash2 } from 'lucide-react'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import FileUpload from '../components/FileUpload.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { formatDate } from '../utils/formatDate.js'

export default function ResumePage() {
  const [resume, setResume] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false)
  const load = useCallback(async () => { try { const { data } = await api.get('/me/uploads/resume'); setResume(data.data.resume) } catch (e) { setError(e.response?.data?.error?.message || 'Could not load your resume.') } finally { setLoading(false) } }, [])
  useEffect(() => { load() }, [load])
  async function visibility(event) { setBusy(true); setError(''); try { const { data } = await api.patch('/me/uploads/resume/visibility', { isPublic: event.target.checked }); setResume(data.data.resume); setMessage(event.target.checked ? 'Resume is public.' : 'Resume is private.') } catch (e) { setError(e.response?.data?.error?.message || 'Could not update resume visibility.') } finally { setBusy(false) } }
  async function remove() { if (!window.confirm('Delete your resume permanently?')) return; setBusy(true); setError(''); try { await api.delete('/me/uploads/resume'); setResume(null); setMessage('Resume deleted.') } catch (e) { setError(e.response?.data?.error?.message || 'Could not delete your resume.') } finally { setBusy(false) } }
  if (loading) return <div className="user-page"><LoadingSpinner label="Loading resume"/></div>
  return <section className="user-page"><div className="user-heading"><div><span className="eyebrow">YOUR PORTFOLIO</span><h1>My resume</h1><p>Keep one current PDF resume and choose whether it can be viewed publicly.</p></div></div>{error && <div className="user-message error" role="alert">{error}</div>}{message && <div className="user-message success" role="status">{message}</div>}
    <div className="resume-panel"><div className="resume-panel-title"><span className="entry-icon"><FileText/></span><div><h2>{resume?.originalName || 'No resume uploaded'}</h2><p>{resume ? `${(resume.size / 1024 / 1024).toFixed(2)} MB · uploaded ${formatDate(resume.uploadedAt)}` : 'PDF only, up to 5 MB.'}</p></div></div>
      <FileUpload endpoint="/me/uploads/resume" kind="pdf" accept="application/pdf,.pdf" currentName={resume?.originalName} disabled={busy} onUploaded={data => { setResume(data.resume); setMessage('Resume uploaded successfully.'); setError('') }}/>
      {resume && <><label className="toggle-row resume-visibility"><span><b>Public resume</b><small>Anyone with your portfolio username can view it.</small></span><input type="checkbox" checked={resume.isPublic} disabled={busy} onChange={visibility}/></label><div className="resume-actions"><a className="button button-secondary" href={resume.file.url} target="_blank" rel="noreferrer"><Download size={16}/> Download resume</a><Button variant="secondary" disabled={busy} onClick={remove}><Trash2 size={16}/> Delete resume</Button></div><p className="resume-private-note"><ShieldCheck size={16}/> Private resumes are excluded from the public resume endpoint.</p></>}
    </div></section>
}
