import React from 'react'
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { useTranslation } from 'react-i18next'
import { Button, Card } from '@/components/ui/index.js'
import { useToast } from '@/context/ToastContext.jsx'

export default function PortfolioShareCard({ url, published }) {
  const { t } = useTranslation('user')
  const { showToast } = useToast()
  const [qr, setQr] = useState('')
  const [qrError, setQrError] = useState(false)
  useEffect(() => {
    let active = true
    if (!published || !url) {
      setQr('')
      setQrError(false)
      return undefined
    }
    setQr('')
    setQrError(false)
    QRCode.toDataURL(url, { width: 256, margin: 2, errorCorrectionLevel: 'M' })
      .then((value) => {
        if (active) setQr(value)
      })
      .catch(() => {
        if (active) setQrError(true)
      })
    return () => {
      active = false
    }
  }, [published, url])
  if (!published || !url) return null
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      showToast({ title: t('linkCopied'), tone: 'success' })
    } catch {
      showToast({ title: t('copyFailed'), tone: 'error' })
    }
  }
  async function share() {
    try {
      await navigator.share({ title: t('sharePortfolio'), url })
    } catch (error) {
      if (error?.name !== 'AbortError') showToast({ title: t('shareFailed'), tone: 'error' })
    }
  }
  return (
    <Card title={t('sharePortfolio')} description={t('sharePortfolioDescription')} className="mt-6">
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        {qr ? (
          <img
            className="size-40 rounded-xl border border-line bg-white p-2"
            src={qr}
            alt={t('qrAlt')}
          />
        ) : qrError ? (
          <p role="alert" className="max-w-40 text-sm text-red-700">
            {t('qrError')}
          </p>
        ) : (
          <div
            className="grid size-40 place-items-center rounded-xl bg-canvas text-sm text-muted"
            aria-busy="true"
          >
            {t('qrLoading')}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={copyLink}>{t('copyLink')}</Button>
          {qr && (
            <Button as="a" variant="secondary" href={qr} download="portfolio-qr.png">
              {t('downloadQr')}
            </Button>
          )}
          {typeof navigator !== 'undefined' && navigator.share && (
            <Button variant="secondary" onClick={share}>
              {t('nativeShare')}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}
