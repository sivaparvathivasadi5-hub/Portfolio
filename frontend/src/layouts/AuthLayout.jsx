import { Link, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher, ThemeToggle } from '@/components/ui/index.js'

export default function AuthLayout() {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink dark:bg-[#171d19] dark:text-[#edf2ec]">
      <header className="flex items-center justify-between px-5 py-5 sm:px-10">
        <Link to="/" className="mini-brand">
          <span className="brand-mark small">
            <span />
            <span />
            <span />
            <span />
          </span>
          foliohub
        </Link>
        <div className="flex items-center gap-3">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="grid flex-1 place-items-center px-5 py-10">
        <Outlet />
      </main>
      <footer className="px-5 py-5 text-center text-xs text-muted">{t('footer.copy')}</footer>
    </div>
  )
}
