import { useEffect, useRef, useState } from 'react'
import { CloudUpload, FileText, Image as ImageIcon } from 'lucide-react'
import api from '../services/api.js'

export default function FileUpload({ endpoint, accept, kind = 'image', currentUrl = '', currentName = '', onUploaded, onError, disabled = false }) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [preview, setPreview] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const limit = kind === 'image' ? 2 * 1024 * 1024 : 5 * 1024 * 1024

  async function upload(file) {
    setError('')
    if (!file) return
    const ext = file.name.split('.').pop().toLowerCase()
    const valid = kind === 'image' ? file.type.startsWith('image/') && ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext) : file.type === 'application/pdf' && ext === 'pdf'
    if (!valid) { setError(kind === 'image' ? 'Choose a JPEG, PNG, WebP, or GIF image.' : 'Choose a PDF file.'); return }
    if (file.size > limit) { setError(`File must be ${kind === 'image' ? '2 MB' : '5 MB'} or smaller.`); return }
    if (file.type.startsWith('image/')) setPreview(URL.createObjectURL(file))
    if (!endpoint) { onError?.('Save this item first, then upload its file.'); return }
    setBusy(true); setProgress(0)
    try {
      const body = new FormData(); body.append('file', file)
      const { data } = await api.post(endpoint, body, { headers: { 'Content-Type': 'multipart/form-data' }, onUploadProgress: event => event.total && setProgress(Math.round(event.loaded * 100 / event.total)) })
      onUploaded?.(data.data)
    } catch (e) { const message = e.response?.data?.error?.message || 'Upload failed. Please try again.'; setError(message); onError?.(message) }
    finally { setBusy(false) }
  }
  const imageUrl = preview || currentUrl
  return <div className={`file-upload ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); upload(event.dataTransfer.files?.[0]) }}>
    <input ref={inputRef} type="file" accept={accept} hidden onChange={event => { upload(event.target.files?.[0]); event.target.value = '' }}/>
    {imageUrl ? <img className="file-upload-preview" src={imageUrl} alt="Selected upload preview"/> : kind === 'image' ? <ImageIcon size={24}/> : <FileText size={24}/>}
    <div><strong>{currentName || (kind === 'image' ? 'Choose an image' : 'Choose a PDF')}</strong><span>Drop a file here or </span><button type="button" disabled={disabled || busy} onClick={() => inputRef.current?.click()}>browse files</button></div>
    {busy && <progress max="100" value={progress}>{progress}%</progress>}{error && <small className="file-upload-error" role="alert">{error}</small>}{busy && <small>{progress}% uploaded</small>}
    <button type="button" className="file-upload-select" disabled={disabled || busy} onClick={() => inputRef.current?.click()} aria-label="Select file"><CloudUpload size={18}/></button>
  </div>
}
