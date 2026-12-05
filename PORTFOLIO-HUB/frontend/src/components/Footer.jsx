import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
export default function Footer() { const { t } = useTranslation(['common', 'marketing']); return <footer className="footer"><div className="container footer-inner"><Link className="brand" to="/"><span className="brand-mark">P</span> portfolio<span>hub</span></Link><p>{t('footer.tagline')}</p><small>{t('footer.copyright', { year: new Date().getFullYear() })}</small></div></footer> }
