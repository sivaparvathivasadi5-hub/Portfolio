import { Heart, Target, Compass } from 'lucide-react'
import MarketingLayout from '../components/MarketingLayout.jsx'
import Card from '../components/Card.jsx'
import { useTranslation } from 'react-i18next'
export default function About() { const { t } = useTranslation('marketing'); return <MarketingLayout><section className="page-hero"><div className="container narrow"><span className="eyebrow">{t('aboutEyebrow')}</span><h1>{t('aboutTitle')}</h1><p>{t('aboutBody')}</p></div></section><section className="section"><div className="container"><div className="feature-grid"><Card><Target className="feature-icon"/><h3>{t('purpose')}</h3><p>{t('purposeBody')}</p></Card><Card><Heart className="feature-icon"/><h3>{t('values')}</h3><p>{t('valuesBody')}</p></Card><Card><Compass className="feature-icon"/><h3>{t('future')}</h3><p>{t('futureBody')}</p></Card></div></div></section></MarketingLayout> }
