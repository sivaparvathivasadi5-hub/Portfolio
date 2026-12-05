import axe from 'axe-core'
import { expect, test } from '@playwright/test'

const publishedPortfolio = {
  portfolioStatus: 'published',
  reviewStatus: 'approved',
  profile: {
    name: 'Asha Rao',
    slug: 'sample-slug',
    headline: 'Product designer',
    bio: 'Designing clear, useful experiences.',
    isPublic: true,
  },
  skills: [{ name: 'Design systems', isPublic: true }],
  projects: [
    {
      title: 'Accessible library',
      summary: 'Reusable components for product teams.',
      featured: true,
      isPublic: true,
    },
  ],
  experience: [],
  education: [],
  certificates: [],
  socialLinks: [{ platform: 'github', url: 'https://github.com/example', isPublic: true }],
}

async function expectNoSeriousAxeViolations(page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForTimeout(50)
  await page.addScriptTag({ content: axe.source })
  const violations = await page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    })
    return results.violations.filter((violation) =>
      ['serious', 'critical'].includes(violation.impact),
    )
  })
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([])
}

async function mockPublishedPortfolio(page) {
  await page.route('**/api/v1/public/sample-slug', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ data: publishedPortfolio }),
    }),
  )
}

test('public landing page has no serious or critical axe violations', async ({ page }) => {
  await page.goto('/')
  await expectNoSeriousAxeViolations(page)
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expectNoSeriousAxeViolations(page)
})

test('published public portfolio has no serious or critical axe violations', async ({ page }) => {
  await mockPublishedPortfolio(page)
  await page.goto('/u/sample-slug')
  await expect(page.getByRole('heading', { name: 'Asha Rao' })).toBeVisible()
  await expectNoSeriousAxeViolations(page)
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expectNoSeriousAxeViolations(page)
})

test('published portfolio fits supported locales at key viewport widths', async ({ page }) => {
  await mockPublishedPortfolio(page)
  await page.goto('/u/sample-slug')
  await expect(page.getByRole('heading', { name: 'Asha Rao' })).toBeVisible()

  for (const language of ['en', 'te', 'hi']) {
    await page.locator('select').selectOption(language)
    await expect(page.locator('html')).toHaveAttribute('lang', language)
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      const dimensions = await page.evaluate(() => ({
        clientWidth: document.documentElement.clientWidth,
        scrollWidth: document.documentElement.scrollWidth,
      }))
      expect(dimensions.scrollWidth, `${language} at ${width}px`).toBeLessThanOrEqual(
        dimensions.clientWidth,
      )
    }
  }
})
