import { useCallback, useEffect, useState } from 'react'
import { Check, Eye, Send } from 'lucide-react'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import ConfirmationDialog from '../components/ConfirmationDialog.jsx'
import PortfolioPreview from '../components/PortfolioPreview.jsx'
import '../styles/portfolio.css'
import { useTranslation } from 'react-i18next'
import { formatDate } from '../utils/formatDate.js'

export default function PortfolioPage() {
  const { t } = useTranslation(['portfolio', 'common'])
  const [data, setData] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [submitting, setSubmitting] = useState(false); const [preview, setPreview] = useState(false); const [confirm, setConfirm] = useState(false)
  const load = useCallback(async () => { try { const result = await api.get('/me/portfolio/status'); setData(result.data.data) } catch (e) { setError(e.response?.data?.error?.message || 'Could not load your portfolio status.') } finally { setLoading(false) } }, [])
  useEffect(() => { load() }, [load])
  async function submit() { setSubmitting(true); setError(''); setMessage(''); try { await api.post('/me/portfolio/submit'); setMessage(t('portfolio:submittedNotice')); await load() } catch (e) { setError(e.response?.data?.error?.message || t('common:genericError')) } finally { setSubmitting(false); setConfirm(false) } }
  if (loading) return <div className="user-page"><LoadingSpinner label={t('common:actions.loading')}/></div>
  if (!data) return <section className="user-page"><div className="user-message error" role="alert">{error || t('common:genericError')}</div><Button onClick={load}>{t('common:actions.tryAgain')}</Button></section>
  const portfolio = data.portfolio; const canSubmit = data.requirements.ready && ['draft', 'rejected'].includes(portfolio.status)
  return <section className="user-page portfolio-page"><div className="user-heading"><div><span className="eyebrow">{t('portfolio:eyebrow')}</span><h1>{t('portfolio:title')}</h1><p>{t('portfolio:subtitle')}</p></div><span className={`portfolio-status-badge ${portfolio.status}`}>{t(`portfolio:status.${portfolio.status}`)}</span></div>
    {error && <div className="user-message error" role="alert">{error}</div>}{message && <div className="user-message success" role="status">{message}</div>}
    {portfolio.status === 'rejected' && portfolio.adminFeedback && <div className="portfolio-feedback"><b>{t('portfolio:rejectedFeedback')}</b><p>{portfolio.adminFeedback}</p><small>{t('portfolio:rejectedHint')}</small></div>}
    {portfolio.status === 'submitted' && <div className="portfolio-lock-note">{t('portfolio:lockedNotice')}</div>}
    <div className="portfolio-workflow-grid"><div className="portfolio-checklist-panel"><div><span className="eyebrow">{t('portfolio:checklist')}</span><h2>{t('portfolio:requiredBeforeReview')}</h2></div><ul>{data.requirements.items.map(item => <li key={item.key} className={item.complete ? 'complete' : ''}><span>{item.complete ? <Check size={15}/> : '!'}</span>{t(`portfolio:${item.key}Requirement`)}</li>)}</ul><p className="portfolio-checklist-hint">{t('portfolio:checklistHint')}</p><Button disabled={!canSubmit || submitting} onClick={() => setConfirm(true)}><Send size={16}/>{submitting ? t('common:actions.loading') : portfolio.status === 'rejected' ? t('portfolio:resubmit') : t('portfolio:submitForReview')}</Button>{!data.requirements.ready && <small className="portfolio-disabled-hint">{t('portfolio:completeMissing')}</small>}{portfolio.reviewedAt && <small className="portfolio-reviewed-date">{t('portfolio:lastReviewed', { date: formatDate(portfolio.reviewedAt) })}</small>}</div>
      <div className="portfolio-preview-panel"><div className="portfolio-preview-toolbar"><div><span className="eyebrow">{t('portfolio:previewPrivate')}</span><h2>{t('portfolio:publicPreview')}</h2></div><Button variant="secondary" onClick={() => setPreview(value => !value)}><Eye size={16}/>{preview ? t('portfolio:hidePreview') : t('portfolio:showPreview')}</Button></div>{preview && <PortfolioPreview content={data.content}/>}</div></div>
    <ConfirmationDialog open={confirm} title={portfolio.status === 'rejected' ? t('portfolio:resubmitConfirmTitle') : t('portfolio:submitConfirmTitle')} message={t('portfolio:submitConfirmMessage')} onCancel={() => setConfirm(false)} onConfirm={submit}/>
  </section>
}
