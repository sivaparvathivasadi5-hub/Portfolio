import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Search, MapPin, ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import LanguageSwitcher from '../components/LanguageSwitcher.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import useDocumentTitle from '../hooks/useDocumentTitle.js'
import '../styles/public.css'

export default function PublicPortfolioSearchPage() {
  const { t } = useTranslation(['portfolio', 'common'])
  const [params, setParams] = useSearchParams()
  const search = params.get('search') || ''; const skill = params.get('skill') || ''; const page = Math.max(1, Number(params.get('page')) || 1)
  const [searchInput, setSearchInput] = useState(search); const [skillInput, setSkillInput] = useState(skill)
  const [items, setItems] = useState([]); const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 }); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useDocumentTitle(t('portfolio:public.discover'))
  useEffect(() => { setSearchInput(search); setSkillInput(skill) }, [search, skill])
  useEffect(() => { let active = true; setLoading(true); setError(''); api.get('/public/portfolios', { params: { ...(search && { search }), ...(skill && { skill }), page } }).then(({ data }) => { if (active) { setItems(data.data.portfolios); setPagination(data.data.pagination) } }).catch(() => { if (active) setError(t('portfolio:public.searchError')) }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, [search, skill, page, t])
  function submit(event) { event.preventDefault(); setParams({ ...(searchInput.trim() && { search: searchInput.trim() }), ...(skillInput.trim() && { skill: skillInput.trim() }) }) }
  function goTo(nextPage) { setParams({ ...(search && { search }), ...(skill && { skill }), page: String(nextPage) }) }
  return <main className="public-shell public-search-shell"><header className="public-topbar"><Link className="public-brand" to="/">Portfolio Hub</Link><LanguageSwitcher compact/></header><section className="public-search-hero"><span className="eyebrow">{t('portfolio:public.discoverEyebrow')}</span><h1>{t('portfolio:public.discover')}</h1><p>{t('portfolio:public.discoverBody')}</p><form className="public-search-form" onSubmit={submit}><label><span>{t('portfolio:public.searchLabel')}</span><input value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder={t('portfolio:public.searchPlaceholder')}/></label><label><span>{t('portfolio:public.skillLabel')}</span><input value={skillInput} onChange={e => setSkillInput(e.target.value)} placeholder={t('portfolio:public.skillPlaceholder')}/></label><Button type="submit"><Search size={16}/>{t('common:actions.search')}</Button></form></section>
  {error && <div className="public-message error" role="alert">{error}</div>}{loading ? <LoadingSpinner label={t('common:actions.loading')}/> : items.length ? <><section className="public-search-grid" aria-label={t('portfolio:public.results')}>{items.map(item => <article className="public-result-card" key={item.username}><Link to={`/portfolio/${encodeURIComponent(item.username)}`} className="public-result-link"><div className="public-result-avatar">{item.profile.profileImage?.url ? <img src={item.profile.profileImage.url} alt=""/> : <span>{item.profile.fullName?.slice(0,1)}</span>}</div><div className="public-result-profile"><h2>{item.profile.fullName}</h2><p>{item.profile.headline}</p>{item.profile.location && <small><MapPin size={13}/>{item.profile.location}</small>}</div><ExternalLink size={16}/></Link>{item.skills.length > 0 && <div className="public-result-skills">{item.skills.slice(0,6).map((s,i) => <span key={`${s.name}-${i}`}>{s.name}</span>)}</div>}{item.featuredProjects.length > 0 && <div className="public-result-featured"><b>{t('portfolio:public.featuredWork')}</b>{item.featuredProjects.map((project,i) => <span key={`${project.title}-${i}`}>{project.title}</span>)}</div>}</article>)}</section><nav className="public-pagination" aria-label={t('portfolio:public.pagination')}><span>{t('common:states.pageOf',{page:pagination.page,pages:Math.max(1,pagination.totalPages)})} · {t('portfolio:public.resultsCount',{count:pagination.total})}</span><div><Button variant="secondary" disabled={page<=1} onClick={()=>goTo(page-1)}><ArrowLeft size={15}/>{t('common:actions.previous')}</Button><Button variant="secondary" disabled={page>=pagination.totalPages} onClick={()=>goTo(page+1)}>{t('common:actions.next')}<ArrowRight size={15}/></Button></div></nav></> : <section className="public-no-results"><Search size={24}/><h2>{t('portfolio:public.noResults')}</h2><p>{t('portfolio:public.noResultsHint')}</p></section>}
  </main>
}
