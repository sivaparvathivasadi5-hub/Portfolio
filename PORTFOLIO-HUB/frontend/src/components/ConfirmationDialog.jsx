import { useEffect } from 'react'
import Button from './Button.jsx'
import { useTranslation } from 'react-i18next'

export default function ConfirmationDialog({ open, title, message, onConfirm, onCancel }) { const { t } = useTranslation('common'); useEffect(() => { if (!open) return; const close = e => e.key === 'Escape' && onCancel(); window.addEventListener('keydown', close); return () => window.removeEventListener('keydown', close) }, [open, onCancel]); if (!open) return null; return <div className="dialog-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onCancel()}><section className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title"><h2 id="dialog-title">{title || t('confirmTitle')}</h2><p>{message}</p><div className="dialog-actions"><Button variant="secondary" onClick={onCancel}>{t('actions.cancel')}</Button><Button onClick={onConfirm}>{t('actions.confirm')}</Button></div></section></div> }
