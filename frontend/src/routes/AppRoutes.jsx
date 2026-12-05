import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import AuthLayout from '@/layouts/AuthLayout.jsx'
import DashboardLayout from '@/layouts/DashboardLayout.jsx'
import PublicLayout from '@/layouts/PublicLayout.jsx'
import ErrorBoundary from '@/components/ErrorBoundary.jsx'
import OfflineBanner from '@/components/OfflineBanner.jsx'
import HealthBadge from '@/components/HealthBadge.jsx'
import DevA11yAuditor from '@/components/DevA11yAuditor.jsx'
import { RouteFocusManager } from '@/hooks/useRouteFocus.js'
import { Skeleton } from '@/components/ui/index.js'
import { RedirectIfAuthed, RequireAuth, RequireRole, RequireSession } from './guards.jsx'

const HomePage = lazy(() => import('@/pages/public/HomePage.jsx'))
const ProfilePage = lazy(() => import('@/pages/public/ProfilePage.jsx'))
const ExplorePage = lazy(() => import('@/pages/public/ExplorePage.jsx'))
const LoginPage = lazy(() => import('@/pages/auth/LoginPage.jsx'))
const ForgotPasswordPage = lazy(() => import('@/pages/auth/ForgotPasswordPage.jsx'))
const ResetPasswordPage = lazy(() => import('@/pages/auth/ResetPasswordPage.jsx'))
const ForceChangePasswordPage = lazy(() => import('@/pages/auth/ForceChangePasswordPage.jsx'))
const AccountStatusPage = lazy(() => import('@/pages/auth/AccountStatusPage.jsx'))
const RegisterPage = lazy(() => import('@/pages/auth/RegisterPage.jsx'))
const AdminHome = lazy(() => import('@/pages/admin/AdminHome.jsx'))
const AdminUsers = lazy(() => import('@/pages/admin/UsersPage.jsx'))
const AdminReviews = lazy(() => import('@/pages/admin/ReviewQueuePage.jsx'))
const AdminReviewDetail = lazy(() => import('@/pages/admin/ReviewDetailPage.jsx'))
const AdminAnalytics = lazy(() => import('@/pages/admin/AdminAnalyticsPage.jsx'))
const AdminAuditLog = lazy(() => import('@/pages/admin/AdminAuditLogPage.jsx'))
const UserHome = lazy(() => import('@/pages/user/UserHome.jsx'))
const UserAnalytics = lazy(() => import('@/pages/user/UserAnalyticsPage.jsx'))
const NotificationsPage = lazy(() => import('@/pages/user/NotificationsPage.jsx'))
const SettingsPage = lazy(() => import('@/pages/user/SettingsPage.jsx'))
const UserProfile = lazy(() => import('@/pages/user/ProfilePage.jsx'))
const UserSkills = lazy(() => import('@/pages/user/SkillsPage.jsx'))
const UserProjects = lazy(() => import('@/pages/user/ProjectsPage.jsx'))
const ProjectEditor = lazy(() => import('@/pages/user/ProjectEditorPage.jsx'))
const UserLinks = lazy(() => import('@/pages/user/SocialLinksPage.jsx'))
const UserTimeline = lazy(() => import('@/pages/user/TimelinePage.jsx'))
const GitHubIntegration = lazy(() => import('@/pages/user/GitHubIntegrationPage.jsx'))
const DocumentsPage = lazy(() => import('@/pages/user/DocumentsPage.jsx'))
const CertificatesPage = lazy(() => import('@/pages/user/CertificatesPage.jsx'))
const PortfolioPreviewPage = lazy(() => import('@/pages/user/PortfolioPreviewPage.jsx'))
const ComponentDemo = lazy(() => import('@/pages/ComponentDemo.jsx'))
const ForbiddenPage = lazy(() =>
  import('@/pages/StatusPage.jsx').then((module) => ({ default: module.ForbiddenPage })),
)
const NotFoundPage = lazy(() =>
  import('@/pages/StatusPage.jsx').then((module) => ({ default: module.NotFoundPage })),
)

function RouteFallback() {
  const { t } = useTranslation('common')
  return (
    <main
      className="mx-auto grid min-h-[45vh] max-w-3xl content-center gap-4 px-5"
      aria-label={t('system.loading')}
    >
      <Skeleton className="h-8 w-1/2" />
      <Skeleton className="h-24" />
    </main>
  )
}

export default function AppRoutes() {
  const { t, i18n } = useTranslation(['common', 'errors'])
  useEffect(() => {
    document.title = t('meta.title', { ns: 'common' })
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', t('meta.description', { ns: 'common' }))
  }, [i18n.resolvedLanguage, t])
  return (
    <>
      <a className="skip-link" href="#main">
        {t('accessibility.skip')}
      </a>
      <RouteFocusManager />
      {import.meta.env.DEV && <DevA11yAuditor />}
      <OfflineBanner />
      {import.meta.env.DEV && <HealthBadge />}
      <ErrorBoundary
        title={t('boundaryTitle', { ns: 'errors' })}
        message={t('boundaryMessage', { ns: 'errors' })}
        retryLabel={t('retry', { ns: 'errors' })}
      >
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route element={<AuthLayout />}>
              <Route
                path="/login"
                element={
                  <RedirectIfAuthed>
                    <LoginPage />
                  </RedirectIfAuthed>
                }
              />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              {import.meta.env.VITE_ENABLE_REGISTRATION === 'true' && (
                <Route
                  path="/register"
                  element={
                    <RedirectIfAuthed>
                      <RegisterPage />
                    </RedirectIfAuthed>
                  }
                />
              )}
              <Route
                path="/account-status"
                element={
                  <RequireSession>
                    <AccountStatusPage />
                  </RequireSession>
                }
              />
              <Route
                path="/force-change-password"
                element={
                  <RequireAuth allowForcedPasswordChange>
                    <ForceChangePasswordPage />
                  </RequireAuth>
                }
              />
            </Route>
            <Route
              path="/admin"
              element={
                <RequireRole role="admin">
                  <DashboardLayout role="admin" />
                </RequireRole>
              }
            >
              <Route index element={<AdminHome />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="reviews/:id" element={<AdminReviewDetail />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="audit-log" element={<AdminAuditLog />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<AdminHome />} />
            </Route>
            <Route
              path="/app"
              element={
                <RequireRole role="user">
                  <DashboardLayout role="user" />
                </RequireRole>
              }
            >
              <Route index element={<UserHome />} />
              <Route path="analytics" element={<UserAnalytics />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="preview" element={<PortfolioPreviewPage />} />
              <Route path="profile" element={<UserProfile />} />
              <Route path="skills" element={<UserSkills />} />
              <Route path="projects" element={<UserProjects />} />
              <Route path="projects/new" element={<ProjectEditor />} />
              <Route path="projects/:id/edit" element={<ProjectEditor />} />
              <Route path="social-links" element={<UserLinks />} />
              <Route path="integrations/github" element={<GitHubIntegration />} />
              <Route path="documents" element={<DocumentsPage />} />
              <Route path="certificates" element={<CertificatesPage />} />
              <Route path="education" element={<UserTimeline resource="education" />} />
              <Route path="experience" element={<UserTimeline resource="experience" />} />
              <Route path="*" element={<UserHome />} />
            </Route>
            <Route path="/u/:slug" element={<PublicLayout />}>
              <Route index element={<ProfilePage />} />
            </Route>
            {import.meta.env.VITE_ENABLE_DIRECTORY === 'true' && (
              <Route path="/explore" element={<PublicLayout />}>
                <Route index element={<ExplorePage />} />
              </Route>
            )}
            {import.meta.env.DEV && <Route path="/__components" element={<ComponentDemo />} />}
            <Route path="/403" element={<ForbiddenPage />} />
            <Route path="/404" element={<NotFoundPage />} />
            <Route path="*" element={<NotFoundPage />} />
            <Route path="/home" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  )
}
