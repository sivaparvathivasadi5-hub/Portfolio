import { useEffect, useState } from 'react'
import { Users, UserCheck, UserX, BriefcaseBusiness, Clock3, CircleCheck, CircleX } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../services/api.js'
import Card from '../components/Card.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import Button from '../components/Button.jsx'
import '../styles/admin.css'
import { useTranslation } from 'react-i18next'

const cards = [
  ['totalUsers', 'Total users', Users, 'navy'], ['activeUsers', 'Active users', UserCheck, 'green'], ['inactiveUsers', 'Inactive users', UserX, 'amber'],
  ['totalPortfolios', 'Total portfolios', BriefcaseBusiness, 'blue'], ['pendingReviews', 'Pending reviews', Clock3, 'amber'], ['approvedPortfolios', 'Approved', CircleCheck, 'green'], ['rejectedPortfolios', 'Rejected', CircleX, 'red'],
]

export default function AdminDashboard() {
  const { t } = useTranslation(['admin', 'common'])
  const [stats, setStats] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true)
  async function load() { setLoading(true); setError(''); try { const { data } = await api.get('/admin/dashboard'); setStats(data.data) } catch (e) { setError(e.response?.data?.error?.message || t('common:genericError')) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  return <section className="admin-page"><div className="admin-page-heading"><div><span className="eyebrow">{t('admin:overview')}</span><h1>{t('admin:dashboardTitle')}</h1><p>{t('admin:dashboardSubtitle')}</p></div><div className="admin-dashboard-actions"><Link to="/admin/portfolios"><Button>{t('admin:reviewPortfolios')}</Button></Link><Link to="/admin/users"><Button variant="secondary">{t('admin:manageUsers')} <span>→</span></Button></Link></div></div>{loading ? <LoadingSpinner label={t('common:actions.loading')}/> : error ? <div className="admin-error" role="alert">{error} <button onClick={load}>{t('common:actions.tryAgain')}</button></div> : <div className="stats-grid">{cards.map(([key, label, Icon, tone]) => <Card key={key} className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><div><span>{t(`admin:${key}`)}</span><strong>{stats?.[key] ?? 0}</strong></div></Card>)}</div>}</section>
}
