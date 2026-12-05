import { describe, expect, it } from 'vitest'
import i18n from '@/i18n/index.js'
import { formatCurrency, formatDate, formatNumber } from './formatters.js'

describe('locale formatters', () => {
  it('formats dates, numbers, and currency using the active language locale', async () => {
    await i18n.changeLanguage('hi')
    expect(formatDate(new Date('2024-01-02T12:00:00Z'))).not.toBe('')
    expect(formatNumber(1234567)).toContain(',')
    expect(formatCurrency(1234.5)).toContain('₹')
    await i18n.changeLanguage('en')
  })
})
