import { expect, test } from '@playwright/test'

test('public shell starts and theme control responds', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /your work, in focus/i })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('language selection updates html lang and survives reload', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/')
  await page.getByRole('combobox', { name: 'Choose language' }).selectOption('te')
  await expect(page.locator('html')).toHaveAttribute('lang', 'te')
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'భాషను ఎంచుకోండి' })).toHaveValue('te')
  const overflowsHorizontally = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  )
  expect(overflowsHorizontally).toBe(false)

  await page.getByRole('combobox', { name: 'భాషను ఎంచుకోండి' }).selectOption('hi')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi')
  for (const route of ['/login', '/admin', '/app', '/u/sample-slug']) {
    await page.goto(route)
    const routeOverflows = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    expect(routeOverflows, `${route} should fit a 360px Hindi viewport`).toBe(false)
  }
})

test('public landing fits supported locales at key viewport widths', async ({ page }) => {
  for (const language of ['en', 'te', 'hi']) {
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto('/')
      await page.locator('select').selectOption(language)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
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

test('route changes move keyboard focus to the new main region', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Get started' }).click()
  await expect(page.locator('main#main')).toBeFocused()
})

test('skip link is the first keyboard target and moves focus to main', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /your work, in focus/i })).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main#main')).toBeFocused()
})

test('development component showcase opens overlay components', async ({ page }) => {
  await page.goto('/__components')
  await expect(page.getByRole('heading', { name: 'UI component library' })).toBeVisible()
  await expect(page.getByLabel('Full name')).toBeVisible()
  await page.getByRole('button', { name: 'Open modal' }).click()
  const modal = page.getByRole('dialog', { name: 'Example modal' })
  await expect(modal).toBeVisible()
  await modal.getByRole('button', { name: 'Close' }).first().click()
  await page.getByRole('button', { name: 'Open drawer' }).click()
  await expect(page.getByRole('dialog', { name: 'Example drawer' })).toBeVisible()
})

test('pseudo-localization can be toggled on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/__components')
  await page.getByRole('button', { name: 'Enable pseudo-localization' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-XA')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('~~~')
})
