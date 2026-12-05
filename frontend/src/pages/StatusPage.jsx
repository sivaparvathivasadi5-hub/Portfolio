import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button, Card } from '@/components/ui/index.js'

export function NotFoundPage() {
  const { t } = useTranslation('errors')
  return <StatusCard code="404" title={t('notFoundTitle')} description={t('notFoundDescription')} />
}
export function ForbiddenPage() {
  const { t } = useTranslation('errors')
  return (
    <StatusCard code="403" title={t('forbiddenTitle')} description={t('forbiddenDescription')} />
  )
}
function StatusCard({ code, title, description }) {
  const { t } = useTranslation('errors')
  return (
    <main id="main" className="grid min-h-[60vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-lg text-center">
        <p className="font-display text-5xl font-bold tracking-tight text-leaf-600">{code}</p>
        <h1 className="mt-3 text-xl font-bold">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
        <Button as={Link} to="/" className="mt-6">
          {t('returnHome')}
        </Button>
      </Card>
    </main>
  )
}
