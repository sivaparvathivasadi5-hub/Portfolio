import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher.jsx'
import NotificationBell from './NotificationBell.jsx'
export default function DashboardNavbar({ title = 'workspace' }) { const { logout } = useAuth(); const { t } = useTranslation('common'); return <header className="dash-nav"><span className="dash-title">{t(`nav.${title}`, { defaultValue: title })}</span><div className="dash-actions"><NotificationBell/><LanguageSwitcher compact/><button className="logout-button" onClick={() => logout()} type="button">{t('actions.signOut')}</button><Link to="/" className="avatar" aria-label={t('nav.home')}>PH</Link></div></header> }
