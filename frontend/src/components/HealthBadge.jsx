import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { checkHealth } from '@/services/health.js'

export default function HealthBadge() {
  const { t } = useTranslation()
  const [state, setState] = useState('loading')
  useEffect(() => {
    const controller = new AbortController()
    checkHealth({ signal: controller.signal })
      .then(() => setState('healthy'))
      .catch((error) => {
        if (error.name !== 'CanceledError') setState('unavailable')
      })
    return () => controller.abort()
  }, [])
  return (
    <div
      className="fixed bottom-3 right-3 z-20 rounded-full border border-line bg-white/90 px-3 py-1.5 text-[11px] text-muted shadow-sm dark:bg-[#202923]"
      role="status"
    >
      {t(`health.${state}`)}
    </div>
  )
}
