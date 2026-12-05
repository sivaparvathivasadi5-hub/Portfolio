let sentry

export function sanitizeSentryEvent(event) {
  return {
    ...event,
    message: event.message ? 'Frontend error' : event.message,
    exception: event.exception
      ? {
          ...event.exception,
          values: event.exception.values?.map(() => ({
            type: 'Error',
            value: 'Frontend error',
          })),
        }
      : undefined,
    transaction: 'frontend',
    user: undefined,
    request: undefined,
    breadcrumbs: undefined,
    contexts: undefined,
    extra: undefined,
    tags: undefined,
    fingerprint: undefined,
    logentry: undefined,
    debug_meta: undefined,
    spans: undefined,
    measurements: undefined,
    threads: undefined,
  }
}

export async function initializeErrorMonitoring() {
  if (import.meta.env.VITE_ENABLE_ERROR_MONITORING !== 'true') return
  const dsn = import.meta.env.VITE_SENTRY_DSN
  if (!dsn) throw new Error('VITE_SENTRY_DSN is required when error monitoring is enabled.')

  sentry = await import('@sentry/react')
  sentry.init({
    dsn,
    environment: import.meta.env.MODE,
    sendDefaultPii: false,
    beforeSend: sanitizeSentryEvent,
  })
}

export function captureError(error) {
  if (sentry && error instanceof Error) sentry.captureException(error)
}
