import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { describe, expect, it, vi } from 'vitest'
import PortfolioShareCard from './PortfolioShareCard.jsx'

const mocks = vi.hoisted(() => ({ toDataURL: vi.fn() }))

vi.mock('qrcode', () => ({
  default: { toDataURL: mocks.toDataURL },
}))

vi.mock('@/context/ToastContext.jsx', () => ({
  useToast: () => ({ showToast: vi.fn() }),
}))

vi.mock('@/components/ui/index.js', () => ({
  Button: ({ children, ...props }) => <a {...props}>{children}</a>,
  Card: ({ title, description, children }) => (
    <section>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </section>
  ),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) =>
      ({
        sharePortfolio: 'Share your portfolio',
        sharePortfolioDescription: 'Share the public page with a link or QR code.',
        qrAlt: 'QR code for your published portfolio',
        qrLoading: 'Creating QR code…',
        copyLink: 'Copy link',
        downloadQr: 'Download QR',
      })[key] || key,
  }),
}))

describe('published portfolio QR sharing', () => {
  it('generates and downloads a QR code for the exact published URL', async () => {
    const url = 'https://folio.example/u/ada-rao'
    mocks.toDataURL.mockResolvedValue('data:image/png;base64,qr')
    render(<PortfolioShareCard url={url} published />)
    await waitFor(() => {
      expect(mocks.toDataURL).toHaveBeenCalledWith(
        url,
        expect.objectContaining({ errorCorrectionLevel: 'M' }),
      )
    })
    expect(
      await screen.findByRole('img', { name: 'QR code for your published portfolio' }),
    ).toHaveAttribute('src', 'data:image/png;base64,qr')
    expect(screen.getByRole('link', { name: 'Download QR' })).toHaveAttribute(
      'href',
      'data:image/png;base64,qr',
    )
  })
})
