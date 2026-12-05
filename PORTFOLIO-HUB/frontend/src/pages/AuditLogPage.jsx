import { useEffect, useState } from 'react'
import { Search, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import api from '../services/api.js'
import Button from '../components/Button.jsx'
import LoadingSpinner from '../components/LoadingSpinner.jsx'
import { formatDate } from '../utils/formatDate.js'
import '../styles/audit.css'

const actions = ['user.created','user.updated','user.status_changed','user.soft_deleted','user.password_reset','user.password_changed','portfolio.reviewed','portfolio.published','portfolio.unpublished','auth.login_failed']

export default function AuditLogPage() {
  const { t } = useTranslation(['admin','common'])
  const [filters,setFilters]=useState({action:'',actor:'',from:'',to:''})
  const [applied,setApplied]=useState(filters)
  const [page,setPage]=useState(1)
  const [data,setData]=useState({logs:[],pagination:{page:1,total:0,totalPages:0}})
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  useEffect(()=>{let active=true;setLoading(true);setError('');api.get('/admin/audit-logs',{params:{page,limit:25,...Object.fromEntries(Object.entries(applied).filter(([,value])=>value))}}).then(({data:response})=>{if(active)setData(response.data)}).catch(e=>{if(active)setError(e.response?.data?.error?.message||t('auditLoadError'))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[page,applied,t])
  function submit(event){event.preventDefault();setPage(1);setApplied({...filters})}
  function clear(){const empty={action:'',actor:'',from:'',to:''};setFilters(empty);setPage(1);setApplied(empty)}
  return <section className="admin-page audit-page"><div className="admin-page-heading"><div><span className="eyebrow">{t('auditEyebrow')}</span><h1>{t('auditTitle')}</h1><p>{t('auditSubtitle')}</p></div></div>
    <form className="audit-filters" onSubmit={submit}><label><span>{t('auditAction')}</span><select value={filters.action} onChange={e=>setFilters({...filters,action:e.target.value})}><option value="">{t('auditAllActions')}</option>{actions.map(action=><option value={action} key={action}>{t(`auditActions.${action}`)}</option>)}</select></label><label><span>{t('auditActor')}</span><div className="audit-actor-input"><Search size={16}/><input value={filters.actor} onChange={e=>setFilters({...filters,actor:e.target.value})} placeholder={t('auditActorPlaceholder')}/></div></label><label><span>{t('auditFrom')}</span><input type="date" value={filters.from} onChange={e=>setFilters({...filters,from:e.target.value})}/></label><label><span>{t('auditTo')}</span><input type="date" value={filters.to} onChange={e=>setFilters({...filters,to:e.target.value})}/></label><div className="audit-filter-actions"><Button type="submit">{t('common:actions.filter')}</Button><Button type="button" variant="secondary" onClick={clear}><X size={15}/>{t('common:actions.clear')}</Button></div></form>
    {error&&<div className="admin-error" role="alert">{error}</div>}
    <div className="audit-table-wrap">{loading?<LoadingSpinner label={t('common:actions.loading')}/>:data.logs.length===0?<div className="audit-empty">{t('auditEmpty')}</div>:<table className="audit-table"><thead><tr><th>{t('auditWhen')}</th><th>{t('auditActor')}</th><th>{t('auditAction')}</th><th>{t('auditTarget')}</th><th>{t('auditDetails')}</th></tr></thead><tbody>{data.logs.map(log=><tr key={log.id}><td><time dateTime={log.createdAt}>{formatDate(log.createdAt,{dateStyle:'medium',timeStyle:'short'})}</time></td><td>{log.actor?<><b>{log.actor.name}</b><small>@{log.actor.username}</small></>:<span>{t('auditUnknownActor')}</span>}</td><td><span className="audit-action-pill">{t(`auditActions.${log.action}`,{defaultValue:log.action})}</span></td><td><span>{log.targetType||'—'}</span>{log.targetId&&<small className="audit-target-id">{log.targetId}</small>}</td><td><pre>{JSON.stringify(log.metadata,null,2)}</pre>{log.ipAddress&&<small>{t('auditIp')}: {log.ipAddress}</small>}</td></tr>)}</tbody></table>}</div>
    {!loading&&data.pagination.totalPages>0&&<div className="audit-pagination"><span>{t('common:states.pageOf',{page:data.pagination.page,pages:data.pagination.totalPages})} · {data.pagination.total} {t('auditEntries')}</span><div><Button variant="secondary" disabled={page<=1} onClick={()=>setPage(value=>value-1)}><ChevronLeft size={16}/>{t('common:actions.previous')}</Button><Button variant="secondary" disabled={page>=data.pagination.totalPages} onClick={()=>setPage(value=>value+1)}>{t('common:actions.next')}<ChevronRight size={16}/></Button></div></div>}
  </section>
}
