import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, BriefcaseBusiness, CircleUserRound, FileBadge, Globe2, Link2, Sparkles } from 'lucide-react'
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react'
import api from '../services/api.js'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import '../styles/user.css'
import '../styles/share.css'
import { useTranslation } from 'react-i18next'

export default function UserDashboard() {
  const { t } = useTranslation(['user', 'common'])
  const [dashboard, setDashboard] = useState(null)
  const [shareInfo, setShareInfo] = useState(null)
  const [shareNotice, setShareNotice] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const qrCanvasRef = useRef(null)
  const qrSvgRef = useRef(null)

  async function load() {
    setLoading(true); setError('')
    try {
      const { data } = await api.get('/me/dashboard')
      setDashboard(data.data)
      try { const share = await api.get('/me/portfolio/share'); setShareInfo(share.data.data) }
      catch { setShareInfo(null) }
    } catch (e) { setError(e.response?.data?.error?.message || 'Could not load your dashboard.') }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function copyPortfolioLink() {
    if (!shareInfo?.publicUrl) return
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(shareInfo.publicUrl)
      else { const input = document.createElement('textarea'); input.value = shareInfo.publicUrl; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select(); const copied = document.execCommand('copy'); input.remove(); if (!copied) throw new Error('copy failed') }
      setShareNotice(t('user:sharePortfolio.copied'))
    } catch { setShareNotice(t('user:sharePortfolio.copyFailed')) }
  }
  function downloadQrPng() {
    const canvas = qrCanvasRef.current?.querySelector('canvas'); if (!canvas) return
    const link = document.createElement('a'); link.download = `portfolio-${dashboard.user.username}.png`; link.href = canvas.toDataURL('image/png'); link.click()
  }
  function downloadQrSvg() {
    const svg = qrSvgRef.current?.querySelector('svg'); if (!svg) return
    const source = new XMLSerializer().serializeToString(svg); const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' }); const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.download = `portfolio-${dashboard.user.username}.svg`; link.href = url; link.click(); URL.revokeObjectURL(url)
  }
  async function sharePortfolio() {
    if (!shareInfo?.publicUrl) return
    if (navigator.share) { try { await navigator.share({ title: `${dashboard.user.name} — Portfolio`, url: shareInfo.publicUrl }) } catch (error) { if (error.name !== 'AbortError') await copyPortfolioLink() } }
    else await copyPortfolioLink()
  }

  if (loading) return <div className="user-page"><LoadingSpinner label={t('common:actions.loading')}/></div>
  if (error) return <div className="user-page"><div className="user-message error" role="alert">{error} <button onClick={load}>{t('common:actions.tryAgain')}</button></div></div>
  const completion = dashboard.profileCompletion
  return <section className="user-page"><div className="user-heading"><div><span className="eyebrow">{t('user:workspace')}</span><h1>{t('user:welcome', { name: dashboard.user.name.split(' ')[0] })}</h1><p>{t('user:dashboardIntro')}</p></div><Link to="/dashboard/profile"><Button><CircleUserRound size={17}/> {t('user:updateProfile')}</Button></Link></div>
    <Card className="completion-card"><div className="completion-copy"><div className="completion-icon"><Sparkles size={19}/></div><div><span className="eyebrow">{t('user:profileCompletion')}</span><h2>{t('user:completePercent', { percent: completion.percentage })}</h2><p>{t('user:profileDetailsCount', { completed: completion.completed, total: completion.total })}</p></div></div><div className="progress-track" role="progressbar" aria-valuenow={completion.percentage} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${completion.percentage}%` }}/></div><Link to="/dashboard/profile" className="user-inline-link">{t('user:completeProfile')} <ArrowRight size={15}/></Link></Card>
    <div className="user-stat-grid"><Card className="user-stat"><BriefcaseBusiness/><span>{t('user:projects')}</span><strong>{dashboard.totalProjects}</strong></Card><Card className="user-stat"><Award/><span>{t('user:skills')}</span><strong>{dashboard.totalSkills}</strong></Card><Card className="user-stat"><FileBadge/><span>{t('user:certificates')}</span><strong>{dashboard.totalCertificates}</strong></Card><Card className="user-stat portfolio-stat"><Globe2/><span>{t('user:portfolioStatus')}</span><strong className={`portfolio-status ${dashboard.portfolioStatus}`}>{t(`common:states.${dashboard.portfolioStatus}`)}</strong><small>{dashboard.isPublished ? t('user:published') : t('user:notPublished')}</small></Card></div>
    {shareInfo?.isAvailable && <Card className="portfolio-share-card"><div className="portfolio-share-copy"><span className="eyebrow">{t('user:sharePortfolio.title')}</span><p>{t('user:sharePortfolio.description')}</p><label className="portfolio-share-url"><span>{t('user:sharePortfolio.linkLabel')}</span><input readOnly value={shareInfo.publicUrl} onFocus={event => event.target.select()} aria-label={t('user:sharePortfolio.linkLabel')}/></label><div className="portfolio-share-actions"><Button variant="secondary" onClick={copyPortfolioLink}>{t('user:sharePortfolio.copyLink')}</Button><Button variant="secondary" onClick={sharePortfolio}>{t('user:sharePortfolio.share')}</Button></div>{shareNotice && <small className="share-notice" role="status">{shareNotice}</small>}</div><div className="portfolio-qr-area"><div className="portfolio-qr-code" ref={qrCanvasRef}><QRCodeCanvas value={shareInfo.publicUrl} size={512} level="H" includeMargin title={t('user:sharePortfolio.qrAlt')}/></div><div className="portfolio-qr-svg-source" ref={qrSvgRef} aria-hidden="true"><QRCodeSVG value={shareInfo.publicUrl} size={512} level="H" includeMargin title={t('user:sharePortfolio.qrAlt')}/></div><div className="portfolio-qr-actions"><Button variant="secondary" onClick={downloadQrPng}>{t('user:sharePortfolio.downloadPng')}</Button><Button variant="secondary" onClick={downloadQrSvg}>{t('user:sharePortfolio.downloadSvg')}</Button></div></div></Card>}
    <div className="quick-actions"><div><span className="eyebrow">{t('user:quickActions')}</span><h2>{t('user:buildStory')}</h2></div><div className="quick-action-grid"><Link to="/dashboard/profile"><Card><CircleUserRound/><span><b>{t('user:updateProfile')}</b><small>{t('user:updateProfileHint')}</small></span><ArrowRight/></Card></Link><Link to="/dashboard/social-links"><Card><Link2/><span><b>{t('user:addSocial')}</b><small>{t('user:addSocialHint')}</small></span><ArrowRight/></Card></Link></div></div>
  </section>
}
