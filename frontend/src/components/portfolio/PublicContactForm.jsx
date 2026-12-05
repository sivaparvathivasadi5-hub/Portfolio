import React, { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/index.js'
import { sendPublicContactMessage } from '@/services/publicPortfolio.js'
import { getContactCooldownSeconds, setContactCooldown } from '@/utils/publicContact.js'

const captchaEnabled = import.meta.env.VITE_ENABLE_CONTACT_CAPTCHA === 'true'

export default function PublicContactForm({ slug, preview = false, deliveryAvailable }) {
  const { t } = useTranslation('public')
  const formId = useId()
  const captchaContainer = useRef(null)
  const captchaInstance = useRef(null)
  const formRef = useRef(null)
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaState, setCaptchaState] = useState('idle')
  const [cooldownSeconds, setCooldownSeconds] = useState(() => getContactCooldownSeconds(slug))
  const [status, setStatus] = useState('idle')

  useEffect(() => {
    setCooldownSeconds(getContactCooldownSeconds(slug))
    setStatus('idle')
  }, [slug])

  useEffect(() => {
    if (cooldownSeconds <= 0) return undefined
    const timer = window.setInterval(() => {
      setCooldownSeconds(getContactCooldownSeconds(slug))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldownSeconds, slug])

  useEffect(() => {
    if (!captchaEnabled || preview || deliveryAvailable === false) return undefined
    const adapter = window.portfolioCaptcha
    if (typeof adapter?.mount !== 'function' || !captchaContainer.current) {
      setCaptchaState('unavailable')
      return undefined
    }
    try {
      captchaInstance.current = adapter.mount(captchaContainer.current, {
        onToken: (token) => {
          setCaptchaToken(typeof token === 'string' ? token : '')
          setCaptchaState('idle')
        },
        onError: () => {
          setCaptchaToken('')
          setCaptchaState('error')
        },
      })
    } catch {
      setCaptchaState('error')
    }
    return () => {
      captchaInstance.current?.destroy?.()
      captchaInstance.current = null
    }
  }, [deliveryAvailable, preview])

  if (deliveryAvailable === false) {
    return (
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm">
        {t('contactDeliveryUnavailable')}
      </p>
    )
  }

  async function submit(event) {
    event.preventDefault()
    if (preview) {
      setStatus('previewOnly')
      return
    }
    if (cooldownSeconds > 0) {
      setStatus('rateLimited')
      return
    }
    const formData = new FormData(event.currentTarget)
    if (String(formData.get('website') || '').trim()) {
      setStatus('spamBlocked')
      return
    }
    if (captchaEnabled && !captchaToken) {
      setStatus('captchaRequired')
      return
    }

    const cooldown = setContactCooldown(slug)
    setCooldownSeconds(cooldown)
    setStatus('submitting')
    const payload = {
      name: String(formData.get('name') || '').trim(),
      email: String(formData.get('email') || '').trim(),
      message: String(formData.get('message') || '').trim(),
      website: '',
      ...(captchaEnabled ? { captchaToken } : {}),
    }
    try {
      const result = await sendPublicContactMessage(slug, payload)
      if (result?.deliveryAvailable === false || result?.emailDeliveryAvailable === false) {
        setStatus('deliveryUnavailable')
        return
      }
      setStatus('success')
      formRef.current?.reset()
      setCaptchaToken('')
      captchaInstance.current?.reset?.()
    } catch (error) {
      if (error?.status === 429) {
        const requestedSeconds = Number(error.retryAfterSeconds)
        const retrySeconds =
          Number.isFinite(requestedSeconds) && requestedSeconds > 0 ? requestedSeconds : 60
        setCooldownSeconds(setContactCooldown(slug, retrySeconds * 1000))
        setStatus('rateLimited')
      } else if (['EMAIL_DELIVERY_UNAVAILABLE', 'EMAIL_NOT_CONFIGURED'].includes(error?.code)) {
        setStatus('deliveryUnavailable')
      } else {
        setStatus('failure')
      }
    }
  }

  const buttonDisabled =
    status === 'submitting' ||
    status === 'deliveryUnavailable' ||
    (!preview && cooldownSeconds > 0) ||
    (!preview && captchaEnabled && (!captchaToken || captchaState !== 'idle'))

  return (
    <div className="rounded-2xl border border-line bg-white p-5 dark:bg-[#202923] sm:p-7">
      <form ref={formRef} onSubmit={submit} className="grid gap-4">
        <div>
          <label htmlFor={`${formId}-name`} className="block text-sm font-medium">
            {t('contactName')}
          </label>
          <input
            id={`${formId}-name`}
            name="name"
            autoComplete="name"
            maxLength={120}
            required
            className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor={`${formId}-email`} className="block text-sm font-medium">
            {t('contactEmailLabel')}
          </label>
          <input
            id={`${formId}-email`}
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor={`${formId}-message`} className="block text-sm font-medium">
            {t('contactMessage')}
          </label>
          <textarea
            id={`${formId}-message`}
            name="message"
            rows={5}
            maxLength={5000}
            required
            className="mt-1.5 w-full rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-sm"
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute -left-[10000px] top-auto size-px overflow-hidden"
        >
          <label htmlFor={`${formId}-website`}>{t('contactHoneypot')}</label>
          <input id={`${formId}-website`} name="website" tabIndex={-1} autoComplete="off" />
        </div>
        {captchaEnabled &&
          (preview ? (
            <p className="text-sm text-muted">{t('contactCaptchaInstructions')}</p>
          ) : (
            <div>
              <p className="mb-2 text-sm font-medium">{t('contactCaptchaLabel')}</p>
              <div
                ref={captchaContainer}
                data-captcha-slot
                role="group"
                aria-label={t('contactCaptchaLabel')}
              />
              {captchaState === 'unavailable' && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {t('contactCaptchaUnavailable')}
                </p>
              )}
              {captchaState === 'error' && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {t('contactCaptchaError')}
                </p>
              )}
              {captchaState === 'idle' && !captchaToken && (
                <p className="mt-2 text-sm text-muted">{t('contactCaptchaInstructions')}</p>
              )}
            </div>
          ))}
        <Button type="submit" disabled={buttonDisabled}>
          {status === 'submitting' ? t('contactSending') : t('contactSend')}
        </Button>
      </form>
      <div className="mt-4" aria-live="polite" aria-atomic="true">
        {status === 'success' && (
          <p role="status" className="text-sm text-emerald-800">
            {t('contactSuccess')}
          </p>
        )}
        {status === 'previewOnly' && (
          <p role="status" className="text-sm text-muted">
            {t('contactPreviewNotice')}
          </p>
        )}
        {status === 'deliveryUnavailable' && (
          <p role="status" className="text-sm text-amber-900">
            {t('contactDeliveryUnavailable')}
          </p>
        )}
        {status === 'failure' && (
          <p role="alert" className="text-sm text-red-700">
            {t('contactFailure')}
          </p>
        )}
        {status === 'spamBlocked' && (
          <p role="alert" className="text-sm text-red-700">
            {t('contactSpamBlocked')}
          </p>
        )}
        {status === 'captchaRequired' && (
          <p role="alert" className="text-sm text-red-700">
            {t('contactCaptchaRequired')}
          </p>
        )}
        {status === 'rateLimited' && (
          <p role="status" className="text-sm text-amber-900">
            {t('contactRateLimited', { seconds: cooldownSeconds })}
          </p>
        )}
        {cooldownSeconds > 0 && !['rateLimited', 'submitting'].includes(status) && (
          <p className="mt-2 text-sm text-muted">
            {t('contactCooldown', { seconds: cooldownSeconds })}
          </p>
        )}
      </div>
    </div>
  )
}
