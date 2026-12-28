import { test, expect } from '@playwright/test'
test('filter and open a shareable record', async ({ page }) => {
  await page.goto('/?view=Projects')
  await page.getByRole('searchbox').fill('gaia')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  await page.locator('tbody a').click()
  await expect(page.locator('h1')).toHaveText('Gaia@home')
})
test('monthly power calculation', async ({ page }) => {
  await page.goto('/?view=Find+My+Project')
  await page.getByLabel('Watts').fill('200')
  await expect(page.locator('output')).toContainText('48.00 kWh')
})
test('archive filters and dates', async ({ page }) => {
  await page.goto('/?view=Project+Archive')
  await page.getByLabel('Computing platform').selectOption('Independent')
  await page.getByRole('searchbox').fill('DreamLab')
  await page.locator('tbody a').click()
  await expect(page.locator('main')).toContainText('Reported end · 2025')
})
