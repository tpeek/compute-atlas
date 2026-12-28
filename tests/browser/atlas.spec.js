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
