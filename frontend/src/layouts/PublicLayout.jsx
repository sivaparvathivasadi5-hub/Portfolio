import { Link, Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher, ThemeToggle } from '@/components/ui/index.js'

export default function PublicLayout() {
  const { t } = useTranslation()
  return (
    <div className="min-h-screen bg-canvas text-ink dark:bg-[#171d19] dark:text-[#edf2ec]">
      <header className="site-header mx-auto flex max-w-[1440px] items-center justify-between px-5 py-5 sm:px-9 lg:px-16">
        <Link to="/" className="mini-brand">
          <span className="brand-mark small">
            <span />
            <span />
            <span />
            <span />
          </span>
          foliohub
        </Link>
        <nav aria-label={t('nav.label')} className="flex items-center gap-3 sm:gap-5">
          {import.meta.env.VITE_ENABLE_DIRECTORY === 'true' && (
            <Link to="/explore" className="nav-link text-sm font-medium">
              {t('explore', { ns: 'public' })}
            </Link>
          )}
          <LanguageSwitcher />
          <ThemeToggle />
          <Link to="/login" className="header-cta">
            {t('nav.signIn')}
          </Link>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="site-footer footer mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-9 lg:px-16">
        <Link to="/" className="mini-brand">
          foliohub
        </Link>
        <p>{t('footer.copy')}</p>
        <Link to="/login" className="back-top">
          {t('nav.signIn')}
        </Link>
      </footer>
    </div>
  )
}
