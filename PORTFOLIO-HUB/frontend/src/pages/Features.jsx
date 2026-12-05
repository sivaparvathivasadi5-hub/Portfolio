import { Globe2, BriefcaseBusiness, QrCode, Share2, Image, ShieldCheck } from 'lucide-react'
import MarketingLayout from '../components/MarketingLayout.jsx'
import Card from '../components/Card.jsx'
import { useTranslation } from 'react-i18next'
const features = [[BriefcaseBusiness, 'professionalProfiles', 'professionalProfilesBody'], [Globe2, 'multilingualPortfolios', 'multilingualPortfoliosBody'], [Share2, 'simpleSharing', 'simpleSharingBody'], [Image, 'projectShowcase', 'projectShowcaseBody'], [QrCode, 'qrReady', 'qrReadyBody'], [ShieldCheck, 'privateByDesign', 'privateByDesignBody']]
export default function Features() { const { t } = useTranslation('marketing'); return <MarketingLayout><section className="page-hero"><div className="container narrow"><span className="eyebrow">{t('toolkit')}</span><h1>{t('featuresTitle')}</h1><p>{t('featuresBody')}</p></div></section><section className="section"><div className="container feature-grid">{features.map(([Icon, title, body]) => <Card key={title}><div className="feature-icon"><Icon/></div><h3>{t(title)}</h3><p>{t(body)}</p></Card>)}</div></section></MarketingLayout> }
