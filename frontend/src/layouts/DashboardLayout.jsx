import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LanguageSwitcher, ThemeToggle } from '@/components/ui/index.js'
import NotificationBell from '@/components/notifications/NotificationBell.jsx'

export default function DashboardLayout({ role }) {
  const { t } = useTranslation(['common', 'admin', 'user'])
  const [menuOpen, setMenuOpen] = useState(false)
  const base = role === 'admin' ? '/admin' : '/app'
  const closeMenu = () => setMenuOpen(false)
  return (
    <div className="min-h-screen bg-canvas text-ink dark:bg-[#171d19] dark:text-[#edf2ec]">
      <div className="flex min-h-screen">
        <aside
          className={`${menuOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-line bg-white p-5 transition-transform dark:bg-[#202923] md:static md:translate-x-0`}
        >
          <div className="mb-10 flex items-center justify-between">
            <Link to="/" className="mini-brand">
              <span className="brand-mark small">
                <span />
                <span />
                <span />
                <span />
              </span>
              foliohub
            </Link>
            <button
              className="rounded-lg p-2 md:hidden"
              aria-label={t('layout.closeMenu')}
              onClick={closeMenu}
            >
              <X size={18} />
            </button>
          </div>
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.14em] text-muted">
            {t(`layout.${role}Area`)}
          </p>
          <nav aria-label={t('layout.dashboardNav')} className="grid gap-1 overflow-y-auto">
            <NavLink
              end
              to={base}
              onClick={closeMenu}
              className={({ isActive }) =>
                `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
              }
            >
              {t('layout.overview')}
            </NavLink>
            <NavLink
              to={`${base}/settings`}
              onClick={closeMenu}
              className={({ isActive }) =>
                `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
              }
            >
              {t('layout.settings')}
            </NavLink>
            {role === 'admin' && (
              <>
                <NavLink
                  to="/admin/users"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('usersTitle', { ns: 'admin' })}
                </NavLink>
                <NavLink
                  to="/admin/reviews"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('reviewsTitle', { ns: 'admin' })}
                </NavLink>
                <NavLink
                  to="/admin/analytics"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('analytics.title', { ns: 'admin' })}
                </NavLink>
                <NavLink
                  to="/admin/audit-log"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('audit.title', { ns: 'admin' })}
                </NavLink>
                <NavLink
                  to="/admin/notifications"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('notifications.title', { ns: 'common' })}
                </NavLink>
              </>
            )}
            {role === 'user' && (
              <>
                <NavLink
                  to="/app/preview"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('previewTitle', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/profile"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('profileTitle', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/analytics"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('analytics.title', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/notifications"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('notifications.title', { ns: 'common' })}
                </NavLink>
                <NavLink
                  to="/app/skills"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('skills', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/projects"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('projects', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/social-links"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('socialLinks', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/integrations/github"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('githubTitle', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/documents"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('documentsTitle', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/certificates"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('certificatesTitle', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/education"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('educationTitle', { ns: 'user' })}
                </NavLink>
                <NavLink
                  to="/app/experience"
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    `rounded-xl px-3 py-2.5 text-sm font-medium ${isActive ? 'bg-leaf-50 text-leaf-700 dark:bg-[#2b3b2d] dark:text-[#dce9dd]' : 'text-muted hover:bg-canvas'}`
                  }
                >
                  {t('experienceTitle', { ns: 'user' })}
                </NavLink>
              </>
            )}
          </nav>
          <div className="mt-auto border-t border-line pt-4">
            <Link to="/" className="text-sm text-muted hover:text-ink">
              {t('layout.backHome')}
            </Link>
          </div>
        </aside>
        {menuOpen && (
          <button
            type="button"
            aria-label={t('layout.closeMenu')}
            onClick={closeMenu}
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
          />
        )}
        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-line bg-white/90 px-4 backdrop-blur sm:px-7 dark:bg-[#202923]/90">
            <div className="flex items-center gap-3">
              <button
                className="rounded-lg border border-line p-2 md:hidden"
                aria-label={t('layout.openMenu')}
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={19} />
              </button>
              <h1 className="text-sm font-semibold">{t(`layout.${role}Area`)}</h1>
            </div>
            <div className="flex items-center gap-3">
              <NotificationBell base={base} />
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </header>
          <main id="main" tabIndex={-1} className="mx-auto max-w-6xl p-5 sm:p-8">
            <Outlet />
          </main>
          <footer className="border-t border-line px-5 py-4 text-xs text-muted sm:px-8">
            {t('footer.copy')}
          </footer>
        </div>
      </div>
    </div>
  )
}
