import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, LockKeyhole } from 'lucide-react'
import MarketingLayout from '../components/MarketingLayout.jsx'
import Button from '../components/Button.jsx'
import Input from '../components/Input.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useTranslation } from 'react-i18next'
import { getLocalizedError } from '../utils/localizeError.js'

export default function Login() {
  const [values, setValues] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { login } = useAuth()
  const { t } = useTranslation(['auth', 'validation'])
  const navigate = useNavigate()
  const location = useLocation()
  async function submit(event) {
    event.preventDefault()
    const next = {}
    if (!/^\S+@\S+\.\S+$/.test(values.email)) next.email = t('validation:validEmail')
    if (!values.password) next.password = t('validation:requiredPassword')
    setErrors(next); setNotice('')
    if (Object.keys(next).length) return
    setSubmitting(true)
    try { const user = await login(values); navigate(location.state?.from?.pathname || (user.role === 'admin' ? '/admin' : '/dashboard'), { replace: true }) }
    catch (error) { setNotice(getLocalizedError(error, t('auth:signInFailed'))) }
    finally { setSubmitting(false) }
  }
  return <MarketingLayout><section className="login-section"><div className="login-card"><Link to="/" className="back-link"><ArrowLeft size={16}/> {t('auth:backHome')}</Link><div className="login-icon"><LockKeyhole/></div><span className="eyebrow">{t('auth:welcome')}</span><h1>{t('auth:title')}</h1><p>{t('auth:subtitle')}</p>{location.state?.passwordChanged&&<div className="notice" role="status">{t('auth:passwordChangedNotice')}</div>}<form onSubmit={submit} noValidate><Input label={t('auth:email')} id="email" type="email" autoComplete="email" placeholder={t('auth:emailPlaceholder')} value={values.email} error={errors.email} onChange={event => setValues({ ...values, email: event.target.value })}/><Input label={t('auth:password')} id="password" type="password" autoComplete="current-password" placeholder={t('auth:passwordPlaceholder')} value={values.password} error={errors.password} onChange={event => setValues({ ...values, password: event.target.value })}/><Button type="submit" className="full-width" disabled={submitting}>{submitting ? t('auth:submitting') : <>{t('auth:submit')} <span>→</span></>}</Button></form>{notice && <div className="notice" role="alert">{notice}</div>}<small className="login-note">{t('auth:notice')}</small></div></section></MarketingLayout>
}
