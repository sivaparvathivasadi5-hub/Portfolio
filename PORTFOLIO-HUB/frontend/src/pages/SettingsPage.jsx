import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Languages, ShieldCheck, LockKeyhole, Eye, EyeOff, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext.jsx'
import { useTranslation } from 'react-i18next'
import api from '../services/api.js'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import Button from '../components/Button.jsx'
import Input from '../components/Input.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import '../styles/user.css'
import '../styles/settings.css'

const strongPassword = value => value.length >= 12 && value.length <= 72 && /[a-z]/.test(value) && /[A-Z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9\s]/.test(value) && !/\s/.test(value)

export default function SettingsPage() {
  const { t } = useTranslation(['user', 'common', 'validation', 'notifications'])
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isUser = user?.role === 'user'
  const [profileLoading,setProfileLoading]=useState(isUser)
  const [isVisible,setIsVisible]=useState(true)
  const [visibilitySaving,setVisibilitySaving]=useState(false)
  const [visibilityError,setVisibilityError]=useState('')
  const [values,setValues]=useState({currentPassword:'',newPassword:'',confirmPassword:''})
  const [passwordError,setPasswordError]=useState('')
  const [passwordSaving,setPasswordSaving]=useState(false)
  const [notice,setNotice]=useState('')

  useEffect(()=>{if(!isUser)return;let active=true;api.get('/me/profile').then(({data})=>{if(active)setIsVisible(data.data.isVisible!==false)}).catch(e=>{if(active)setVisibilityError(e.response?.data?.error?.message||t('settings.profileLoadError'))}).finally(()=>{if(active)setProfileLoading(false)});return()=>{active=false}},[isUser,t])
  async function toggleVisibility(event){const next=event.target.checked;setVisibilitySaving(true);setVisibilityError('');try{await api.patch('/me/settings/public-visibility',{isVisible:next});setIsVisible(next)}catch(e){setVisibilityError(e.response?.data?.error?.message||t('settings.visibilityError'))}finally{setVisibilitySaving(false)}}
  async function changePassword(event){event.preventDefault();setPasswordError('');setNotice('');if(!strongPassword(values.newPassword)){setPasswordError(t('settings.passwordStrength'));return}if(values.newPassword!==values.confirmPassword){setPasswordError(t('settings.passwordMismatch'));return}setPasswordSaving(true);try{await api.patch('/me/settings/password',{currentPassword:values.currentPassword,newPassword:values.newPassword});await logout();navigate('/login',{replace:true,state:{passwordChanged:true}})}catch(e){setPasswordError(e.response?.data?.error?.message||t('settings.passwordChangeError'))}finally{setPasswordSaving(false)}}
  return <section className="user-page settings-page"><div className="user-heading"><div><span className="eyebrow">{t('settings.accountEyebrow')}</span><h1>{t('settingsTitle')}</h1><p>{t('settingsSubtitle')}</p></div></div>
    <section className="settings-card"><div className="settings-card-heading"><span><Languages size={20}/></span><div><h2>{t('common:language')}</h2><p>{t('accountLanguageHint')}</p></div></div><LanguageSwitcher/></section>
    <section className="settings-card"><div className="settings-card-heading"><span><UserRound size={20}/></span><div><h2>{t('settings.accountInformation')}</h2><p>{t('settings.accountReadOnly')}</p></div></div><dl className="settings-account-grid"><div><dt>{t('fullName')}</dt><dd>{user?.name}</dd></div><div><dt>{t('email')}</dt><dd>{user?.email}</dd></div><div><dt>{t('username')}</dt><dd>@{user?.username}</dd></div><div><dt>{t('settings.accountRole')}</dt><dd>{t(`settings.roles.${user?.role}`)}</dd></div><div><dt>{t('settings.statusLabel')}</dt><dd>{t(`common:states.${user?.status}`)}</dd></div></dl></section>
    {isUser&&<section className="settings-card"><div className="settings-card-heading"><span>{profileLoading?<LoadingSpinner label={t('common:actions.loading')}/>:<Eye size={20}/>}</span><div><h2>{t('visibilityTitle')}</h2><p>{t('settings.visibilityDescription')}</p></div><label className="settings-toggle"><span className="sr-only">{t('settings.publicVisibility')}</span><input type="checkbox" checked={isVisible} disabled={profileLoading||visibilitySaving} onChange={toggleVisibility}/><i/></label></div>{visibilityError&&<p className="settings-error" role="alert">{visibilityError}</p>}<small className="settings-help">{t('settings.visibilityHelp')}</small></section>}
    <section className="settings-card"><div className="settings-card-heading"><span><LockKeyhole size={20}/></span><div><h2>{t('settings.changePassword')}</h2><p>{t('settings.passwordSecurityHint')}</p></div></div><form className="settings-password-form" onSubmit={changePassword}><Input id="current-password" label={t('settings.currentPassword')} type="password" autoComplete="current-password" required minLength="1" maxLength="72" value={values.currentPassword} onChange={e=>setValues({...values,currentPassword:e.target.value})}/><Input id="new-password" label={t('settings.newPassword')} type="password" autoComplete="new-password" required minLength="12" maxLength="72" value={values.newPassword} onChange={e=>setValues({...values,newPassword:e.target.value})}/>{values.newPassword&&<small className={strongPassword(values.newPassword)?'password-strength strong':'password-strength'}>{strongPassword(values.newPassword)?t('settings.passwordStrong'):t('settings.passwordStrength')}</small>}<Input id="confirm-password" label={t('settings.confirmPassword')} type="password" autoComplete="new-password" required minLength="12" maxLength="72" value={values.confirmPassword} onChange={e=>setValues({...values,confirmPassword:e.target.value})}/>{passwordError&&<div className="form-error" role="alert">{passwordError}</div>}{notice&&<div className="user-message success" role="status">{notice}</div>}<p className="settings-help"><EyeOff size={14}/>{t('settings.passwordSignOutNotice')}</p><Button type="submit" disabled={passwordSaving}>{passwordSaving?t('common:actions.loading'):t('settings.changePassword')}</Button></form></section>
  </section>
}
