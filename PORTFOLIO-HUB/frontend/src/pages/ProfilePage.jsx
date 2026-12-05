import { useCallback, useEffect, useRef, useState } from 'react'
import { Save, UserRound } from 'lucide-react'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import Input from '../components/Input.jsx'
import FileUpload from '../components/FileUpload.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import '../styles/user.css'
import { useTranslation } from 'react-i18next'

const blank = { fullName: '', headline: '', email: '', username: '', phone: '', location: '', bio: '', profileImageUrl: '', isVisible: true, isPhonePublic: false, isEmailPublic: false }
const usernamePattern = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])$/

export default function ProfilePage() {
  const { t } = useTranslation(['user', 'common', 'validation'])
  const [form, setForm] = useState(blank); const [originalUsername, setOriginalUsername] = useState(''); const [usernameState, setUsernameState] = useState('idle')
  const usernameCheckSequence = useRef(0)
  const [loading, setLoading] = useState(true); const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [message, setMessage] = useState('')
  useEffect(() => { let active = true; api.get('/me/profile').then(({ data }) => { if (!active) return; const profile = data.data; const username = profile.username || ''; setOriginalUsername(username); setUsernameState('current'); setForm({ fullName: profile.fullName || '', headline: profile.headline || '', email: profile.email || '', username, phone: profile.phone || '', location: profile.location || '', bio: profile.bio || '', profileImageUrl: profile.profileImage?.url || '', isVisible: profile.isVisible ?? true, isPhonePublic: profile.isPhonePublic ?? false, isEmailPublic: profile.isEmailPublic ?? false }) }).catch(e => { if (active) setError(e.response?.data?.error?.message || t('user:profileLoadError')) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [t])

  const checkUsername = useCallback(async (username) => {
    const requestSequence = ++usernameCheckSequence.current
    if (!username) { setUsernameState('idle'); return }
    if (username === originalUsername) { setUsernameState('current'); return }
    if (!usernamePattern.test(username)) { setUsernameState('invalid'); return }
    setUsernameState('checking')
    try { const { data } = await api.get('/me/username-availability', { params: { username } }); if (requestSequence === usernameCheckSequence.current) setUsernameState(data.data.available ? 'available' : 'taken') }
    catch { if (requestSequence === usernameCheckSequence.current) setUsernameState('invalid') }
  }, [originalUsername])
  useEffect(() => { const timer = setTimeout(() => checkUsername(form.username.trim().toLowerCase()), 350); return () => clearTimeout(timer) }, [form.username, checkUsername])

  function update(field, value) { setForm(previous => ({ ...previous, [field]: value })); setMessage('') }
  function updateUsername(value) { const normalized = value.toLowerCase(); usernameCheckSequence.current += 1; setUsernameState(normalized === originalUsername ? 'current' : normalized ? 'checking' : 'idle'); update('username', normalized) }
  async function submit(event) {
    event.preventDefault(); setError(''); setMessage('')
    const usernameChanged = form.username.trim().toLowerCase() !== originalUsername
    if (!form.fullName.trim() || !/^\S+@\S+\.\S+$/.test(form.email) || (usernameChanged && !usernamePattern.test(form.username.trim().toLowerCase()))) { setError(t('validation:checkProfile')); return }
    if (usernameState === 'taken' || usernameState === 'invalid') { setError(t('validation:usernameAvailable')); return }
    setSaving(true)
    try { const { data } = await api.patch('/me/profile', { ...form, username: form.username.trim().toLowerCase() }); setOriginalUsername(data.data.username); setUsernameState('current'); setMessage(t('notifications:profileSaved')) }
    catch (e) { setError(e.response?.data?.error?.message || t('user:profileSaveError')) }
    finally { setSaving(false) }
  }

  if (loading) return <div className="user-page"><LoadingSpinner label={t('common:actions.loading')}/></div>
  return <section className="user-page"><div className="user-heading"><div><span className="eyebrow">{t('user:yourInformation')}</span><h1>{t('user:profileTitle')}</h1><p>{t('user:profileSubtitle')}</p></div><div className={`visibility-badge ${form.isVisible ? 'visible' : 'hidden'}`}><span/>{t('user:publicProfile')} · {form.isVisible ? t('common:states.active') : t('common:states.inactive')}</div></div>
    {error && <div className="user-message error" role="alert">{error}</div>}{message && <div className="user-message success" role="status">{message}</div>}
    <form className="profile-form" onSubmit={submit}>
      <div className="profile-form-grid"><div className="profile-photo-panel"><div className="profile-photo-preview">{form.profileImageUrl ? <img src={form.profileImageUrl} alt={t('user:profileImage')} onError={event => { event.currentTarget.style.display = 'none' }}/> : <UserRound size={40}/>}</div><span className="eyebrow">{t('user:profileImage')}</span><p>{t('user:profileImageHint')}</p><FileUpload endpoint="/me/uploads/profile-image" accept="image/jpeg,image/png,image/webp,image/gif" currentUrl={form.profileImageUrl} onUploaded={data => { update('profileImageUrl', data.profileImage.url); setMessage(t('notifications:profileSaved')) }}/></div>
        <div className="profile-fields"><div className="profile-fields-grid"><Input id="profile-full-name" label={t('user:fullName')} required value={form.fullName} onChange={event => update('fullName', event.target.value)}/><Input id="profile-headline" label={t('user:headline')} placeholder={t('user:headlinePlaceholder')} value={form.headline} onChange={event => update('headline', event.target.value)}/><Input id="profile-email" label={t('user:email')} type="email" required value={form.email} onChange={event => update('email', event.target.value)}/><div><Input id="profile-username" label={t('user:username')} required value={form.username} onChange={event => updateUsername(event.target.value)}/><small className={`username-hint ${usernameState}`}>{({ idle: t('user:usernameHint'), checking: t('user:usernameChecking'), available: t('user:usernameAvailable'), taken: t('user:usernameTaken'), invalid: t('user:usernameInvalid'), current: t('user:usernameCurrent') })[usernameState]}</small></div><Input id="profile-phone" label={t('user:phone')} type="tel" value={form.phone} onChange={event => update('phone', event.target.value)}/><Input id="profile-location" label={t('user:location')} placeholder={t('user:locationPlaceholder')} value={form.location} onChange={event => update('location', event.target.value)}/></div><label className="field" htmlFor="profile-bio"><span>{t('user:biography')}</span><textarea id="profile-bio" rows="5" maxLength="3000" placeholder={t('user:bioPlaceholder')} value={form.bio} onChange={event => update('bio', event.target.value)}/><small className="char-count">{form.bio.length}/3000</small></label></div></div>
      <div className="privacy-panel"><div><span className="eyebrow">{t('user:visibilityPrivacy')}</span><h2>{t('user:visibilityTitle', { defaultValue: 'Choose what appears publicly' })}</h2></div><label className="toggle-row"><span><b>{t('user:publicProfile')}</b><small>{t('user:publicProfileHint')}</small></span><input type="checkbox" checked={form.isVisible} onChange={event => update('isVisible', event.target.checked)}/></label><label className="toggle-row"><span><b>{t('user:showEmail')}</b><small>{t('user:showEmailHint')}</small></span><input type="checkbox" checked={form.isEmailPublic} onChange={event => update('isEmailPublic', event.target.checked)}/></label><label className="toggle-row"><span><b>{t('user:showPhone')}</b><small>{t('user:showPhoneHint')}</small></span><input type="checkbox" checked={form.isPhonePublic} onChange={event => update('isPhonePublic', event.target.checked)}/></label></div>
      <div className="profile-save-row"><span>{t('user:profileChangesHint', { defaultValue: 'Changes are saved to your account.' })}</span><Button type="submit" disabled={saving || usernameState === 'checking'}><Save size={16}/>{saving ? t('common:actions.loading') : t('user:saveProfile')}</Button></div>
    </form>
  </section>
}
