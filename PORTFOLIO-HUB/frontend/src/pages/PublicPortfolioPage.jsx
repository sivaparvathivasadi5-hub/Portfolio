import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Search } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import PortfolioPreview from '../components/PortfolioPreview.jsx'
import useDocumentTitle from '../hooks/useDocumentTitle.js'
import '../styles/public.css'
import '../styles/share.css'

function updateMeta(name, content, property = false) {
  const attr = property ? 'property' : 'name'
  let element = document.head.querySelector(`meta[${attr}="${name}"]`)
  const created = !element
  if (!element) { element = document.createElement('meta'); element.setAttribute(attr, name); document.head.appendChild(element) }
  const previous = element.getAttribute('content')
  element.setAttribute('content', content || '')
  return () => { if (created) element.remove(); else if (previous === null) element.remove(); else element.setAttribute('content', previous) }
}

export default function PublicPortfolioPage() {
  const { username = '' } = useParams()
  const { t } = useTranslation(['portfolio', 'common'])
  const [portfolio, setPortfolio] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const exportRef = useRef(null)
  useDocumentTitle(portfolio?.profile?.fullName || t('portfolio:public.notFoundTitle'))
  useEffect(() => {
    let active = true
    setLoading(true); setNotFound(false); setPortfolio(null)
    api.get(`/public/portfolios/${encodeURIComponent(username)}`).then(({ data }) => { if (active) setPortfolio(data.data.portfolio) }).catch(() => { if (active) setNotFound(true) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [username])
  useEffect(() => {
    if (!portfolio) return
    const title = `${portfolio.profile.fullName} — ${portfolio.profile.headline || t('portfolio:public.portfolio')}`
    const description = (portfolio.profile.bio || portfolio.profile.headline || t('portfolio:public.defaultDescription')).slice(0, 300)
    const cleanups = [updateMeta('description', description), updateMeta('og:title', title, true), updateMeta('og:description', description, true), updateMeta('og:type', 'profile', true), updateMeta('og:url', window.location.href, true), updateMeta('og:image', portfolio.profile.profileImage?.url || '', true), updateMeta('twitter:card', 'summary_large_image')]
    let canonical = document.head.querySelector('link[rel="canonical"]'); const madeCanonical = !canonical; if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical) } const priorHref = canonical.href; canonical.href = window.location.href
    return () => { cleanups.forEach(cleanup => cleanup()); if (madeCanonical) canonical.remove(); else canonical.href = priorHref }
  }, [portfolio, t])
  if (loading) return <main className="public-shell"><LoadingSpinner label={t('common:actions.loading')}/></main>
  if (notFound || !portfolio) return <main className="public-shell"><header className="public-topbar"><Link className="public-brand" to="/">Portfolio Hub</Link><LanguageSwitcher compact/></header><section className="public-not-found"><span className="eyebrow">404</span><h1>{t('portfolio:public.notFoundTitle')}</h1><p>{t('portfolio:public.notFoundBody')}</p><div><Link to="/portfolios"><Button variant="secondary"><Search size={16}/>{t('portfolio:public.discover')}</Button></Link><Link to="/"><Button><ArrowLeft size={16}/>{t('common:nav.home')}</Button></Link></div></section></main>
  const content = { profile: portfolio.profile, projects: portfolio.projects, skills: portfolio.skills, certificates: portfolio.certificates, education: portfolio.education, experience: portfolio.experience, socialLinks: portfolio.socialLinks, ...(portfolio.resume && { resume: { isPublic: true, file: { url: portfolio.resume.url }, originalName: portfolio.resume.originalName } }) }
  async function downloadPdf() {
    setPdfBusy(true); setPdfError('')
    try {
      await document.fonts?.ready
      const html2pdf = (await import('html2pdf.js')).default
      await html2pdf().set({ margin: [10, 9, 10, 9], filename: `portfolio-${portfolio.username}.pdf`, image: { type: 'jpeg', quality: .98 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['css', 'legacy'] } }).from(exportRef.current).save()
    } catch { setPdfError(t('portfolio:public.pdfError')) }
    finally { setPdfBusy(false) }
  }
  return <main className="public-shell"><header className="public-topbar"><Link className="public-brand" to="/">Portfolio Hub</Link><div className="public-topbar-actions"><Link to="/portfolios">{t('portfolio:public.discover')}</Link><Button variant="secondary" disabled={pdfBusy} onClick={downloadPdf}><Download size={16}/>{pdfBusy ? t('portfolio:public.pdfPreparing') : t('portfolio:public.downloadPdf')}</Button><LanguageSwitcher compact/></div></header>{pdfError && <div className="public-message error" role="alert">{pdfError}</div>}<div className="pdf-public-content" ref={exportRef}><PortfolioPreview content={content}/></div><footer className="public-footer"><Link to="/portfolios">{t('portfolio:public.discover')}</Link><span>Portfolio Hub</span></footer></main>
}
