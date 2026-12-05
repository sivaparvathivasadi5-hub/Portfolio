import { useCallback, useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import PortfolioPreview from '../components/PortfolioPreview.jsx'
import '../styles/portfolio.css'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../utils/formatDate.js'

const tabs = [['pending', 'tabPending'], ['approved', 'tabApproved'], ['rejected', 'tabRejected'], ['all', 'tabAll']]
const label = (status, t) => t(`common:states.${status}`)

function PortfolioDetails({ id }) {
  const { t } = useTranslation(['admin', 'common', 'portfolio'])
  const [data, setData] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [feedback, setFeedback] = useState(''); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('')
  const load = useCallback(async () => { try { const result = await api.get(`/admin/portfolios/${id}`); setData(result.data.data) } catch (e) { setError(e.response?.data?.error?.message || 'Could not load this portfolio.') } finally { setLoading(false) } }, [id])
  useEffect(() => { load() }, [load])
  async function review(status) { setBusy(true); setError(''); setNotice(''); try { const { data: result } = await api.patch(`/admin/portfolios/${id}/review`, { status, ...(feedback.trim() && { feedback: feedback.trim() }) }); setData(previous => ({ ...previous, portfolio: result.data.portfolio })); setFeedback(''); setNotice(status === 'approved' ? t('admin:portfolioApprovedNotice') : t('admin:portfolioRejectedNotice')) } catch (e) { setError(e.response?.data?.error?.message || t('admin:reviewError')) } finally { setBusy(false) } }
  async function publish(isPublished) { setBusy(true); setError(''); try { const { data: result } = await api.patch(`/admin/portfolios/${id}/publish`, { isPublished }); setData(previous => ({ ...previous, portfolio: result.data.portfolio })); setNotice(isPublished ? t('admin:publishedNotice') : t('admin:unpublishedNotice')) } catch (e) { setError(e.response?.data?.error?.message || t('admin:publishError')) } finally { setBusy(false) } }
  if (loading) return <LoadingSpinner label={t('common:actions.loading')}/>
  if (!data) return <div className="admin-error" role="alert">{error}<Link to="/admin/portfolios"> {t('admin:backToPortfolios')}</Link></div>
  const { portfolio, content } = data
  return <><div className="admin-page-heading portfolio-detail-heading"><div><Link className="portfolio-back-link" to="/admin/portfolios"><ChevronLeft size={15}/>{t('admin:backToPortfolios')}</Link><span className="eyebrow">{t('admin:portfolioDetails')}</span><h1>{content.profile?.fullName || content.owner?.name || t('admin:portfolioDetails')}</h1><p>{content.owner?.email} · @{content.owner?.username}</p></div><span className={`portfolio-status-badge ${portfolio.status}`}>{label(portfolio.status, t)}{portfolio.isPublished ? ` · ${t('user:published')}` : ''}</span></div>
    {error && <div className="admin-error" role="alert">{error}</div>}{notice && <div className="admin-notice" role="status">{notice}</div>}
    {portfolio.adminFeedback && <div className="portfolio-feedback"><b>Latest feedback</b><p>{portfolio.adminFeedback}</p></div>}
    {portfolio.status === 'submitted' && <section className="portfolio-review-controls"><div><span className="eyebrow">{t('admin:reviewDecision')}</span><h2>{t('admin:approveOrRequest')}</h2><p>{t('admin:rejectionHint')}</p></div><label className="field"><span>{t('admin:feedback')}</span><textarea rows="3" maxLength="3000" value={feedback} onChange={event => setFeedback(event.target.value)} placeholder={t('admin:feedbackPlaceholder')}/></label><div className="portfolio-review-actions"><Button variant="secondary" disabled={busy || !feedback.trim()} onClick={() => review('rejected')}>{t('admin:rejectWithFeedback')}</Button><Button disabled={busy} onClick={() => review('approved')}>{t('admin:approvePortfolio')}</Button></div></section>}
    {portfolio.status === 'approved' && <section className="portfolio-publish-controls"><div><span className="eyebrow">{t('admin:publication')}</span><h2>{portfolio.isPublished ? t('admin:portfolioPublic') : t('admin:portfolioApproved')}</h2><p>{portfolio.isPublished ? t('admin:visitorAccess') : t('admin:publishHint')}</p></div><Button variant={portfolio.isPublished ? 'secondary' : 'primary'} disabled={busy} onClick={() => publish(!portfolio.isPublished)}>{portfolio.isPublished ? t('admin:unpublish') : t('admin:publish')}</Button></section>}
    <PortfolioPreview content={content}/>
  </>
}

export default function AdminPortfoliosPage() {
  const { t } = useTranslation(['admin', 'common', 'user'])
  const { id } = useParams()
  const [status, setStatus] = useState('pending'); const [page, setPage] = useState(1); const [search, setSearch] = useState(''); const [query, setQuery] = useState(''); const [data, setData] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const load = useCallback(async () => { setLoading(true); setError(''); try { const { data: result } = await api.get('/admin/portfolios', { params: { status, page, limit: 10, ...(query && { search: query }) } }); setData(result.data) } catch (e) { setError(e.response?.data?.error?.message || t('admin:loadError')) } finally { setLoading(false) } }, [page, query, status, t])
  useEffect(() => { if (!id) load() }, [id, load])
  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 300); return () => clearTimeout(timer) }, [search])
  if (id) return <section className="admin-page portfolio-admin-page"><PortfolioDetails id={id}/></section>
  return <section className="admin-page portfolio-admin-page"><div className="admin-page-heading"><div><span className="eyebrow">{t('admin:portfolioManagement')}</span><h1>{t('admin:portfolioReviews')}</h1><p>{t('admin:reviewsSubtitle')}</p></div></div>
    <div className="portfolio-admin-tabs">{tabs.map(([value, title]) => <button key={value} className={status === value ? 'active' : ''} onClick={() => { setStatus(value); setPage(1) }}>{t(`admin:${title}`)}</button>)}</div>
    <div className="portfolio-admin-toolbar"><label className="user-search"><Search size={17}/><input aria-label={t('admin:searchOwners')} placeholder={t('admin:searchOwners')} value={search} onChange={event => setSearch(event.target.value)}/></label>{data && <span>{data.pagination.total} {t('admin:portfolioReviews').toLowerCase()}</span>}</div>
    {error && <div className="admin-error" role="alert">{error}</div>}{loading ? <LoadingSpinner label={t('common:actions.loading')}/> : !data?.portfolios.length ? <div className="portfolio-empty-state"><h2>{t('admin:emptyPortfolios')}</h2><p>{t('admin:emptyPortfoliosHint')}</p></div> : <div className="portfolio-admin-table-wrap"><table className="portfolio-admin-table"><thead><tr><th>{t('admin:owner')}</th><th>{t('admin:status')}</th><th>{t('admin:submitted')}</th><th>{t('admin:updated')}</th><th/></tr></thead><tbody>{data.portfolios.map(item => <tr key={item._id}><td><b>{item.userId?.name || t('common:states.notCompleted')}</b><small>{item.userId?.email || ''}</small></td><td><span className={`portfolio-status-badge ${item.status}`}>{label(item.status, t)}</span></td><td>{item.submittedAt ? formatDate(item.submittedAt) : '—'}</td><td>{formatDate(item.updatedAt)}</td><td><Link className="portfolio-open-link" to={`/admin/portfolios/${item._id}`}>{t('admin:review')} <ChevronRight size={15}/></Link></td></tr>)}</tbody></table></div>}
    {!loading && data?.pagination.totalPages > 1 && <div className="portfolio-pagination"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={15}/>{t('common:actions.previous')}</Button><span>{t('common:states.pageOf', { page, pages: data.pagination.totalPages })}</span><Button variant="secondary" disabled={page >= data.pagination.totalPages} onClick={() => setPage(value => value + 1)}>{t('common:actions.next')}<ChevronRight size={15}/></Button></div>}
  </section>
}
