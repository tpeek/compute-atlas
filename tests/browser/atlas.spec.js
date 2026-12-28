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
test('network activity stays separate from queues', async ({ page }) => {
  await page.goto('/?view=Live+Status')
  await expect(page.locator('h2').filter({ hasText: '7-day activity' })).toHaveCount(2)
  await page.getByRole('link', { name: 'GIMPS', exact: true }).click()
  await expect(page.locator('main')).not.toContainText('Queue history')
})
test('trends switch metric family and range', async ({ page }) => {
  await page.goto('/?view=Historical+Trends&project=gaiahome')
  await page.locator('#days').selectOption('30')
  await page.locator('#metric').selectOption('hosts')
  await expect(page.locator('#plot h2')).toContainText('Hosts with recent credit')
  await page.locator('#which').selectOption('folding')
  await expect(page.locator('#plot h2')).toContainText('CPUs')
  await expect(page.locator('main')).toContainText('1996')
})
test('historical daily archive uses dated reports and switches windows', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T18:00:00Z'))
  await page.goto('/?view=Historical+Trends')
  await expect(page.locator('#plot h2')).toContainText('Estimated TFLOP/s')
  await page.locator('#days').selectOption('180')
  await expect(page.locator('#plot tbody tr')).toHaveCount(180)
  await page.locator('#metric').selectOption('newUsers')
  await expect(page.locator('#plot tbody tr').first()).toContainText('2026-12-27')
  await expect(page.locator('#plot tbody tr').first()).toContainText('15')
})
test('historical values are keyboard reachable', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-28T18:00:00Z'))
  await page.goto('/?view=Historical+Trends')
  const region = page.getByRole('region', { name: 'Historical readings' })
  await region.focus()
  await expect(region).toBeFocused()
})
test('event evidence distinguishes sources within one project', async ({ page }) => {
  await page.goto('/?id=dreamlab')
  await expect(page.getByText('Primary source ↗')).toHaveCount(1)
  await expect(page.getByText('Provisional date ↗')).toHaveCount(1)
  await page.goto('/?id=seti')
  await expect(page.locator('main')).toContainText('Distribution pause · 2020-03-31')
})
test('independent sources have distinct activity windows', async ({ page }) => {
  await page.goto('/?view=Live+Status')
  await expect(page.locator('main')).toContainText('KataGo · Last day')
  await expect(page.locator('main')).toContainText('Grantnet OpenBench · Snapshot')
  await page.goto('/?view=Historical+Trends&project=katago')
  await expect(page.locator('#metric')).toContainText('Training games')
})
test('source archives show only reported dates and support year drilldown', async ({ page }) => {
  await page.goto('/?view=Historical+Trends&archive=worldcommunitygrid')
  await expect(page.locator('#plot h2')).toHaveText('Results returned')
  await page.locator('#year').selectOption('2004')
  await expect(page.locator('#plot tbody tr')).toHaveCount(2)
  await expect(page.locator('#plot')).toContainText('2004-11')
  await page.locator('#which').selectOption('folding')
  await page.locator('#metric').selectOption('archive')
  await expect(page.locator('#plot')).toContainText('Distinct publication titles')
  await expect(page.locator('#year')).toBeHidden()
  await page.locator('#metric').selectOption('cpus')
  await expect(page.locator('#days')).toBeVisible()
})
test('archive links use available years and fall back on unknown ones', async ({ page }) => {
  const base = '/?view=Historical+Trends&archive=worldcommunitygrid'
  await page.goto(base + '&year=unknown')
  await expect(page.locator('#year')).toHaveValue('')
  await expect(page.getByRole('link', { name: 'Link to this view' })).not.toHaveAttribute(
    'href',
    /year=/,
  )
  await page.goto(base + '&year=2004')
  await expect(page.getByRole('link', { name: 'Link to this view' })).toHaveAttribute(
    'href',
    /year=2004$/,
  )
  await expect(page.locator('#plot')).toContainText('Range · 2004-11-16 to 2004-12-31')
})
