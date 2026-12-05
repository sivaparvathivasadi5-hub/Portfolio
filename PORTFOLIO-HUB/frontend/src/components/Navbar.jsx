import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import Button from './Button.jsx'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from './LanguageSwitcher.jsx'

export default function Navbar() { const { t } = useTranslation(['common', 'marketing']); const [open, setOpen] = useState(false); const links = [[t('marketing:about'), '/about'], [t('marketing:features'), '/features'], [t('common:nav.discover'), '/portfolios']]; return <header className="site-header"><nav className="container nav" aria-label={t('common:nav.home')}><Link className="brand" to="/"><span className="brand-mark">P</span> portfolio<span>hub</span></Link><button className="menu-toggle" aria-label={open ? t('common:actions.close') : t('marketing:start')} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button><div className={`nav-links ${open ? 'nav-open' : ''}`}>{links.map(([label, path]) => <NavLink key={path} to={path} onClick={() => setOpen(false)}>{label}</NavLink>)}<LanguageSwitcher compact/><Link to="/login" onClick={() => setOpen(false)}><Button>{t('marketing:start')}</Button></Link></div></nav></header> }
