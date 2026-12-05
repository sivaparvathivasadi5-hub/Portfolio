import { Link } from 'react-router-dom'
import MarketingLayout from '../components/MarketingLayout.jsx'
import Button from '../components/Button.jsx'
import { useTranslation } from 'react-i18next'

export default function NotFound() { const { t } = useTranslation('marketing'); return <MarketingLayout><section className="page-hero"><div className="container narrow"><span className="eyebrow">{t('notFoundEyebrow')}</span><h1>{t('notFoundTitle')}</h1><p>{t('notFoundBody')}</p><Link to="/"><Button>{t('returnHome')}</Button></Link></div></section></MarketingLayout> }
