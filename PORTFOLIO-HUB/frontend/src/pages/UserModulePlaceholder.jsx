import { useParams } from 'react-router-dom'
import { Construction } from 'lucide-react'
import Card from '../components/Card.jsx'
import '../styles/user.css'

const titles = { projects: 'Projects', skills: 'Skills', certificates: 'Certificates', education: 'Education', experience: 'Experience', resume: 'Resume', portfolio: 'Portfolio', settings: 'Settings' }
export default function UserModulePlaceholder() { const { module } = useParams(); const title = titles[module] || 'Workspace'; return <section className="user-page"><span className="eyebrow">YOUR WORKSPACE</span><h1>{title}</h1><Card className="module-placeholder"><Construction/><h2>{title} module</h2><p>This section is part of your workspace navigation. Its editing tools will be added in a later phase.</p></Card></section> }
