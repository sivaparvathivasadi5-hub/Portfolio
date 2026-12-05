import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PreferencesProvider } from '@/context/PreferencesContext.jsx'
import { AuthProvider } from '@/context/AuthContext.jsx'
import { ToastProvider } from '@/context/ToastContext.jsx'
import AppRoutes from '@/routes/AppRoutes.jsx'
import { Skeleton } from '@/components/ui/index.js'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
})

export default function App() {
  const { t } = useTranslation('common')
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <PreferencesProvider>
          <Suspense
            fallback={
              <main
                className="mx-auto grid min-h-screen max-w-3xl content-center gap-4 px-5"
                aria-label={t('system.loading')}
              >
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-24" />
              </main>
            }
          >
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </Suspense>
        </PreferencesProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}
