import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import PublicContactForm from './PublicContactForm.jsx'

const mocks = vi.hoisted(() => ({ send: vi.fn() }))

vi.mock('@/services/publicPortfolio.js', () => ({
  sendPublicContactMessage: mocks.send,
}))

vi.mock('@/components/ui/index.js', () => ({
  Button: ({ children, ...props }) => <button {...props}>{children}</button>,
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key, values) =>
      ({
        contactName: 'Your name',
        contactEmailLabel: 'Your email',
        contactMessage: 'Message',
        contactHoneypot: 'Leave this field empty',
        contactSend: 'Send message',
        contactSending: 'Sending…',
        contactSuccess: 'Your message has been sent.',
        contactFailure: 'We could not send your message.',
        contactDeliveryUnavailable: 'Message delivery is unavailable.',
        contactRateLimited: `Try again in ${values?.seconds} seconds.`,
        contactCooldown: `Wait ${values?.seconds} seconds.`,
        contactSpamBlocked: 'This message could not be submitted.',
        contactCaptchaLabel: 'Security verification',
        contactCaptchaPreview: 'Security verification is available on the live page.',
        contactCaptchaInstructions: 'Complete verification.',
        contactCaptchaUnavailable: 'Security verification is not configured.',
        contactCaptchaError: 'Security verification failed.',
        contactCaptchaRequired: 'Complete the security verification.',
        contactPreviewNotice: 'Preview only.',
      })[key] || key,
  }),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function fillContactForm() {
  fireEvent.change(screen.getByLabelText('Your name'), { target: { value: 'Rae Example' } })
  fireEvent.change(screen.getByLabelText('Your email'), {
    target: { value: 'rae@example.test' },
  })
  fireEvent.change(screen.getByLabelText('Message'), {
    target: { value: 'I would like to discuss a project.' },
  })
  fireEvent.submit(screen.getByRole('button', { name: 'Send message' }).closest('form'))
}

describe('public contact form', () => {
  it('posts the message and reports server-side delivery unavailability', async () => {
    mocks.send.mockResolvedValue({ emailDeliveryAvailable: false })
    render(<PublicContactForm slug="contact-delivery-test" />)
    fillContactForm()

    await waitFor(() => expect(mocks.send).toHaveBeenCalledOnce())
    expect(mocks.send).toHaveBeenCalledWith(
      'contact-delivery-test',
      expect.objectContaining({
        name: 'Rae Example',
        email: 'rae@example.test',
        message: 'I would like to discuss a project.',
        website: '',
      }),
    )
    expect(await screen.findByText('Message delivery is unavailable.')).toBeInTheDocument()
  })

  it('blocks a filled honeypot without sending the message', async () => {
    render(<PublicContactForm slug="contact-honeypot-test" />)
    const form = screen.getByRole('button', { name: 'Send message' }).closest('form')
    fireEvent.change(form.querySelector('[name="website"]'), {
      target: { value: 'https://spam.example' },
    })
    fireEvent.submit(form)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This message could not be submitted.',
    )
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('announces successful delivery and a retryable failure accessibly', async () => {
    mocks.send.mockResolvedValueOnce({ accepted: true })
    const successView = render(<PublicContactForm slug="contact-success-test" />)
    fillContactForm()
    expect(await screen.findByRole('status')).toHaveTextContent('Your message has been sent.')
    successView.unmount()

    mocks.send.mockRejectedValueOnce({ status: 503 })
    render(<PublicContactForm slug="contact-failure-test" />)
    fillContactForm()
    expect(await screen.findByRole('alert')).toHaveTextContent('We could not send your message.')
  })

  it('uses the server retry window for a rate-limited response', async () => {
    mocks.send.mockRejectedValueOnce({ status: 429, retryAfterSeconds: 90 })
    render(<PublicContactForm slug="contact-rate-limit-test" />)
    fillContactForm()

    expect(await screen.findByText('Try again in 90 seconds.')).toBeInTheDocument()
  })

  it('shows delivery unavailable without presenting a sendable form', () => {
    render(<PublicContactForm slug="contact-disabled-test" deliveryAvailable={false} />)
    expect(screen.getByRole('status')).toHaveTextContent('Message delivery is unavailable.')
    expect(screen.queryByRole('button', { name: 'Send message' })).not.toBeInTheDocument()
  })

  it('previews the form without sending a real message', async () => {
    render(<PublicContactForm slug="contact-preview-test" preview />)
    fillContactForm()

    expect(await screen.findByRole('status')).toHaveTextContent('Preview only.')
    expect(mocks.send).not.toHaveBeenCalled()
  })
})
