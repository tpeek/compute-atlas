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
test('Mac preferences separate CPU listings and persist across visits', async ({ page }) => {
  await page.goto('/?view=Find+My+Project')
  await page.getByRole('combobox', { name: 'Platform' }).selectOption('apple')
  await page.getByLabel('Project preference').selectOption('only')
  await expect(page.locator('#matches')).toContainText('BOINC Central')
  await expect(page.locator('#matches')).not.toContainText('Rosetta@home')
  await expect(page.locator('#matches')).not.toContainText('CPU + GPU')
  await expect(page.locator('#matches')).not.toContainText('LODA')
  await expect(page.locator('#finder-link')).toHaveAttribute('href', /system=apple&priority=only/)
  await page.goto('/?view=Find+My+Project')
  await expect(page.locator('#priority')).toHaveValue('only')
  await page.locator('#system').selectOption('intel')
  await expect(page.locator('#matches')).toContainText('Rosetta@home')
  await expect(page.locator('#matches')).not.toContainText('World Community Grid')
})
test('project directory can filter CPU-only listings', async ({ page }) => {
  await page.goto('/?view=Projects&processor=cpu')
  await expect(page.locator('tbody')).toContainText('DENIS@Home')
  await expect(page.locator('tbody')).not.toContainText('World Community Grid')
  await page.locator('#processor').selectOption('mixed')
  await expect(page.locator('tbody')).toContainText('World Community Grid')
})
test('GIMPS discovery archive preserves daily activity controls', async ({ page }) => {
  await page.goto('/?view=Historical+Trends&archive=gimps&year=2008')
  await expect(page.locator('#plot h2')).toHaveText('Mersenne prime discoveries')
  await expect(page.locator('#plot tbody tr')).toHaveCount(2)
  await expect(page.locator('#plot')).toContainText('2008-08')
  await page.locator('#metric').selectOption('newUsers')
  await expect(page.locator('#days')).toBeVisible()
})
test('climate citations retain annual precision and pre-launch context', async ({ page }) => {
  await page.goto('/?view=Historical+Trends&archive=climatepredictionnet')
  await expect(page.locator('#plot h2')).toHaveText('Climate bibliography entries')
  await expect(page.locator('#plot')).toContainText('before the September 2003')
  await expect(page.locator('#plot tbody tr').last()).toContainText('1999')
  await expect(page.locator('#period')).toBeHidden()
  await expect(page.locator('#days')).toBeHidden()
})
test('observation downloads list the archived runs and survive a missing index', async ({
  page,
}) => {
  await page.goto('/?view=Historical+Trends')
  const link = page.locator('#months a').first()
  const response = await page.request.get(new URL(await link.getAttribute('href'), page.url()).href)
  const runs = await response.json()
  await expect(link).toContainText(runs.length + ' run')
  await page.route('**/months/index.json', (route) => route.abort())
  await page.reload()
  await expect(page.locator('#months')).toContainText('Monthly files unavailable')
  await expect(page.locator('#plot h2')).toBeVisible()
})
test('daily queues distinguish empty, failed and repeated readings', async ({ page }) => {
  await page.goto('/?view=Historical+Trends')
  const report = page.getByRole('region', { name: 'Daily queue readings' })
  const gaia = report.getByRole('row').filter({ hasText: 'Gaia@home' })
  await expect(gaia).toContainText('2 of 2 (100.0%)')
  await expect(gaia).toContainText('0 of 3 (0.0%)')
  await expect(report.getByRole('link', { name: 'LODA' })).toHaveAttribute('href', '?id=loda')
  const denis = report.getByRole('row').filter({ hasText: 'DENIS@Home' })
  await expect(denis).toContainText('3 of 3 (100.0%)')
  await expect(denis.locator('td').first()).toHaveText('—')
  await page.route('**/daily/*.json', (route) => route.abort())
  await page.reload()
  await expect(page.locator('#daily-report')).toContainText('Daily report unavailable')
  await expect(page.locator('#months a').first()).toBeVisible()
})
test('queue comparison matches source hours and flags insufficient history', async ({ page }) => {
  await page.route('**/history.json', async (route) => {
    const data = await (await route.fetch()).json()
    const stamp = '2026-12-28T17:45:00Z'
    data.unshift({ time: stamp, results: { gaiahome: { time: stamp, ready: 679, running: 0 } } })
    await route.fulfill({ json: data })
  })
  await page.goto('/?view=Historical+Trends')
  const region = page.getByRole('region', { name: 'Queue changes by project' })
  await expect(region).toContainText('Gaia@home')
  await expect(region).toContainText('+100.0%')
  await page.getByLabel('Compare periods').selectOption('720')
  await expect(region).toBeHidden()
  await expect(page.locator('#comparison')).toContainText('No matching hours')
})
test('annual register filters individual events by evidence', async ({ page }) => {
  await page.goto('/?view=Historical+Trends#milestones')
  const register = page.getByRole('region', { name: 'Annual milestones' })
  const universe = register.getByRole('link', { name: 'Universe@Home', exact: true })
  await expect(universe).toHaveCount(2)
  await page.getByLabel('Date source').selectOption('primary')
  await expect(universe).toHaveCount(1)
  await expect(
    register.locator('tr').filter({ has: page.getByText('2024', { exact: true }) }),
  ).toContainText('Universe@Home')
  await page.getByLabel('Date source').selectOption('provisional')
  await expect(universe).toHaveCount(1)
  await expect(
    register.locator('tr').filter({ has: page.getByText('2015', { exact: true }) }),
  ).toContainText('Universe@Home')
  await universe.click()
  await expect(page.locator('main')).toContainText('Server maintenance continued')
})
test('research links follow reviewed papers and the SETI pause cites Berkeley', async ({
  page,
}) => {
  await page.goto('/?view=Scientific+Impact')
  await expect(
    page.locator('main section:not(#library):not(#value) a[href^="https://doi.org/"]'),
  ).toHaveCount(3)
  const climate = page.locator('section:not(#library):not(#value)').filter({ hasText: '2005' })
  await expect(climate.locator('a[href^="https://doi.org/"]')).toHaveAttribute(
    'href',
    'https://doi.org/10.1038/nature03301',
  )
  await page.goto('/?view=News')
  await expect(
    page
      .locator('section')
      .filter({ hasText: 'SETI@home' })
      .getByText('Read source', { exact: false }),
  ).toHaveAttribute(
    'href',
    'https://setiathome.ssl.berkeley.edu/forum_thread.php?id=85267&postid=2035182',
  )
})
test('bibliographies support search, years, project filters and paging', async ({ page }) => {
  await page.goto('/?view=Scientific+Impact')
  const root = page.locator('#library')
  const status = root.getByRole('status')
  await expect(root.locator('li')).toHaveCount(10)
  await root.getByRole('button', { name: 'Next' }).click()
  await expect(status).toContainText('11–20')
  await root.getByLabel('Bibliography').selectOption('folding')
  await expect(status).toContainText('1–10')
  await root.getByRole('searchbox').fill('34031561')
  await expect(root.locator('li a')).toHaveAttribute(
    'href',
    'https://pubmed.ncbi.nlm.nih.gov/34031561/',
  )
  await root.getByLabel('Listed year').selectOption('2001')
  await expect(status).toContainText('No matches')
  await root.getByRole('searchbox').clear()
  await root.getByLabel('Bibliography').selectOption('climatepredictionnet')
  await expect(root.locator('li a').first()).toHaveAttribute('href', /^https:\/\/doi\.org\/10\./)
})
test('reviewed findings survive index failure', async ({ page }) => {
  await page.route('**/citations.json', (route) => route.abort())
  await page.goto('/?view=Scientific+Impact')
  await expect(page.locator('#library')).toContainText('Reference index unavailable')
  await expect(
    page.locator('main section:not(#library):not(#value) a[href^="https://doi.org/"]'),
  ).toHaveCount(3)
})
test('closed Leela Zero archive keeps Go and chess records separate', async ({ page }) => {
  await page.goto('/?id=leelazero')
  await expect(page.locator('main')).toContainText('288 total · 239 reported dates')
  await expect(page.locator('main')).toContainText('Final snapshot')
  await expect(page.locator('main')).not.toContainText('No validated sample')
  await page.goto('/?view=Historical+Trends&archive=leelazero&year=2018')
  await expect(page.locator('#plot')).toContainText('151 total')
  await page.locator('#which').selectOption('leelachesszero')
  await page.locator('#metric').selectOption('archive')
  await expect(page.locator('#plot h2')).toHaveText('Chess network records')
})
test('RIPE Atlas displays country means over reported days without summing snapshots', async ({
  page,
}) => {
  await page.goto('/?view=Historical+Trends&archive=ripeatlas&year=2014')
  const table = page.getByRole('region', { name: 'Average connected probes' })
  const june = table.locator('tbody tr').filter({ hasText: '2014-06' })
  await expect(june.locator('td')).toHaveText(['2014-06', '78.3', '543.8', '749.1', '18'])
  await page.locator('#year').selectOption('')
  await expect(table.locator('tbody tr').last()).toContainText('2014')
  await page.route('**/probes.json', (route) => route.abort())
  await page.reload()
  await expect(page.locator('#plot')).toContainText('Archive unavailable')
  await page.locator('#which').selectOption('leelazero')
  await expect(page.locator('#plot')).toContainText('Go training network uploads')
})
test('Mac applications show reviewed versions and filter by runtime', async ({ page }) => {
  await page.goto('/?view=Find+My+Project&system=apple&priority=only')
  const results = page.locator('#matches')
  await expect(results).toContainText('Universal Docker app')
  await page.getByLabel('Mac application').selectOption('standard')
  await expect(results).not.toContainText('BOINC Central')
  await expect(results).toContainText('DENIS@Home')
  const denis = results.locator('tr').filter({ hasText: 'DENIS@Home' })
  await denis.locator('summary').click()
  await expect(denis.getByText('Application source', { exact: false })).toBeVisible()
  await expect(page.locator('#finder-link')).toHaveAttribute('href', /setup=standard/)
  await page.reload()
  await expect(page.locator('#setup')).toHaveValue('standard')
  await page.locator('#system').selectOption('intel')
  await expect(results).toContainText('Rosetta@home')
  await expect(results).not.toContainText('RNA World')
  await expect(results).not.toContainText('rosetta python projects')
  await page.locator('#system').selectOption('Microsoft Windows')
  await expect(page.locator('#setup')).toBeHidden()
})
test('electricity plan combines machines, saves on request and stays out of shared links', async ({
  page,
}) => {
  await page.goto('/?view=Find+My+Project&system=apple&priority=only&setup=standard')
  const root = page.locator('#power')
  const first = root.getByRole('group', { name: 'Computer group 1' })
  await first.getByLabel('Computers').fill('2')
  await first.getByLabel('Watts').fill('20')
  await first.getByLabel('Hours / day').fill('12')
  await root.getByLabel('Price / kWh').fill('0.25')
  await root.getByText('Add computer group').click()
  await expect(root.getByText('Save plan', { exact: true })).toBeDisabled()
  const second = root.getByRole('group', { name: 'Computer group 2' })
  await second.getByLabel('Watts').fill('10')
  await second.getByLabel('Hours / day').fill('24')
  await expect(root.locator('output')).toContainText(
    '21.60 kWh over 30 days · cost 5.40 over 30 days or 65.70',
  )
  await root.getByText('Save plan', { exact: true }).click()
  await expect(page.locator('#finder-link')).not.toHaveAttribute('href', /watts|price|hours|0\.25/i)
  await page.reload()
  await expect(root.locator('output')).toContainText('21.60 kWh')
  await root.getByRole('button', { name: 'Remove group 2' }).click()
  await expect(root.locator('output')).toContainText('14.40 kWh')
  await root.getByText('Forget saved plan').click()
  await page.reload()
  await expect(first.getByLabel('Watts')).toHaveValue('100')
  await expect(page.locator('#setup')).toHaveValue('standard')
})
test('rendering announcements stay separate from project starts', async ({ page }) => {
  await page.goto('/?view=Historical+Trends')
  await page.getByText('SheepIt milestones').click()
  const rows = page.locator('#frames tbody tr')
  await expect(rows).toHaveCount(12)
  await expect(rows.first()).toContainText('200,000')
  await expect(rows.last()).toContainText('200,000,000')
  await expect(rows.last().locator('a')).toHaveAttribute(
    'href',
    'https://www.sheepit-renderfarm.com/news/1643030012',
  )
  await page.goto('/?id=electricsheep')
  await expect(page.locator('main')).toContainText('Founder Scott Draves')
})

test('reviewed project dates link to primary announcements', async ({ page }) => {
  for (const [id, date] of [
    ['boinccentral', '2021-11-26'],
    ['denishome', '2015-03-20'],
    ['sidockhome', '2020-10-23'],
    ['mlchome', '2020-07'],
  ]) {
    await page.goto('/?id=' + id)
    await expect(page.locator('main')).toContainText('Reported launch · ' + date)
    await expect(page.getByText('Primary source ↗').first()).toBeVisible()
  }
  await expect(page.locator('main')).toContainText('Reported end · 2022-10')
})
test('SheepIt live snapshot and render time archive keep their units', async ({ page }) => {
  await page.goto('/?view=Live+Status')
  await expect(page.locator('main')).toContainText('SheepIt · Snapshot')
  await page.goto('/?view=Historical+Trends&archive=sheepit')
  await expect(page.locator('#plot h2')).toHaveText('Reported render time (months)')
  await expect(page.locator('#plot')).toContainText('reported dates')
  await expect(page.locator('#metric')).toContainText('Connected render clients')
  await page.locator('#year').selectOption('2026')
  await expect(page.locator('#plot tbody')).toContainText('2026-10')
  await page.goto('/?id=sheepit')
  await expect(page.locator('main')).toContainText('SheepIt · Snapshot')
  await expect(page.locator('#frames tbody tr')).toHaveCount(12)
})

test('value preferences carry across scientific impact, detail and CPU finder', async ({
  page,
}) => {
  await page.goto('/?view=Scientific+Impact#value')
  const panel = page.locator('#value')
  await expect(panel.getByRole('row').filter({ hasText: 'DENIS@Home' })).toContainText('5 / 5')
  await expect(panel.getByRole('row').filter({ hasText: 'GIMPS' })).toContainText('2 / 5')
  await panel.getByLabel('Health and disease research').selectOption('3')
  await expect(panel.getByRole('row').filter({ hasText: 'DENIS@Home' })).toContainText('3 / 5')
  await panel.getByLabel('Personal rating for DENIS@Home').selectOption('4')
  await page.goto('/?id=denishome')
  await expect(page.locator('#project-value')).toContainText('4 / 5')
  await page.locator('#project-value select').selectOption('0')
  await page.reload()
  await expect(page.locator('#project-value [data-score]')).toHaveText('0 / 5')
  await page.goto('/?view=Find+My+Project&system=apple&priority=only&setup=standard')
  const denis = page.locator('#matches tr').filter({ hasText: 'DENIS@Home' })
  await expect(denis).toContainText('Value · 0 / 5')
  await expect(page.locator('#rank')).toHaveValue('value')
  await page.locator('#rank').selectOption('queue')
  await expect(page.locator('#finder-link')).toHaveAttribute('href', /rank=queue/)
  await page.goto('/?id=denishome')
  await page.locator('#project-value select').selectOption('')
  await expect(page.locator('#project-value [data-score]')).toHaveText('3 / 5')
})

test('value sort and threshold compose with CPU filters and handle unrated projects', async ({
  page,
}) => {
  await page.goto('/?view=Find+My+Project&system=apple&priority=only&setup=all')
  const matches = page.locator('#matches')
  await expect(matches).toContainText('DENIS@Home')
  await expect(matches).toContainText('BOINC Central')
  await page.locator('#min-value').selectOption('4')
  await expect(matches).toContainText('DENIS@Home')
  await expect(matches).not.toContainText('BOINC Central')
  await page.locator('#rank').selectOption('value-asc')
  await expect(page.locator('#finder-link')).toHaveAttribute('href', /rank=value-asc&min-value=4/)
  await page.reload()
  await expect(page.locator('#min-value')).toHaveValue('4')
  await expect(page.locator('#rank')).toHaveValue('value-asc')
  await page.locator('#min-value').selectOption('unrated')
  await expect(matches).toContainText('BOINC Central')
  await expect(matches).not.toContainText('DENIS@Home')

  await page.goto('/?view=Projects&sort=value&min-value=4')
  await expect(page.locator('#rows')).toContainText('DENIS@Home')
  await expect(page.locator('#rows')).not.toContainText('GIMPS')
  await expect(page.locator('#rows tbody tr').first()).toContainText('Value · 5 / 5')
  await page.locator('#sort').selectOption('value-asc')
  await expect(page.locator('#rows tbody tr').first()).toContainText('Value · 4 / 5')
  await page.locator('#min-value').selectOption('unrated')
  await expect(page.locator('#rows')).toContainText('BOINC Central')
  await expect(page.locator('#rows')).not.toContainText('DENIS@Home')

  await page.goto('/?view=Scientific+Impact#value')
  await page.locator('#value-filter').selectOption('5')
  await expect(page.locator('#value-rows')).toContainText('DENIS@Home')
  await expect(page.locator('#value-rows')).not.toContainText('GIMPS')
  await page.getByLabel('Personal rating for DENIS@Home').selectOption('2')
  await expect(page.locator('#value-rows')).not.toContainText('DENIS@Home')
  await expect(page.locator('#value-filter')).toBeFocused()
  await page.locator('#value-filter').selectOption('0')
  await page.locator('#value-sort').selectOption('value-asc')
  await expect(page.locator('#value-rows tr').first()).toContainText('1 / 5')
  await expect(page.locator('#value-rows')).not.toContainText('BOINC Central')
})

test('archive-only projects show source records and valid chart labels', async ({ page }) => {
  for (const [id, title] of [
    ['worldcommunitygrid', 'Results returned'],
    ['climatepredictionnet', 'Climate bibliography entries'],
  ]) {
    await page.goto('/?id=' + id)
    await expect(page.locator('main')).toContainText(title)
    await expect(page.locator('main')).not.toContainText('undefined')
    await page.goto('/?view=Historical+Trends&project=' + id)
    await expect(page.locator('#metric')).toContainText('archive')
    await expect(page.locator('#plot h2')).toHaveText(title)
  }
  await page.goto('/')
  await expect(page.locator('svg [fill="undefined"], svg [stroke="undefined"]')).toHaveCount(0)
})

test('finder shows compatible projects even without observations', async ({ page }) => {
  await page.route('**/recent.json', (route) => route.abort())
  await page.goto('/?view=Find+My+Project&system=apple&priority=any')
  await expect(page.locator('header')).toContainText('Observation data unavailable')
  await expect(page.locator('#matches')).toContainText('Compatible projects · no confirmed work')
  await expect(page.locator('#matches')).toContainText('DENIS@Home')
  await expect(page.locator('#matches')).toContainText('Amicable Numbers')
  await page.locator('#priority').selectOption('prefer')
  await expect(page.locator('#matches')).toContainText('CPU only · no confirmed work')
  await expect(page.locator('#matches')).toContainText(
    'Other compatible projects · no confirmed work',
  )
})

test('missing optional PrimeNet report does not block other historical charts', async ({
  page,
}) => {
  await page.route('**/primenet.json', (route) => route.abort())
  await page.goto('/?view=Historical+Trends&project=denishome')
  await expect(page.locator('#plot h2')).toContainText('Tasks ready')
  await page.locator('#which').selectOption('worldcommunitygrid')
  await expect(page.locator('#plot h2')).toContainText('Results returned')
})

test('blocked browser storage leaves navigation and filters usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('Blocked', 'SecurityError')
      },
    })
  })
  await page.goto('/?view=Find+My+Project&system=apple&priority=only')
  await expect(page.locator('#matches')).toContainText('DENIS@Home')
  await page.locator('#min-value').selectOption('5')
  await expect(page.locator('#matches')).not.toContainText('BOINC Central')
  await page.locator('#theme').click()
  await page.goto('/?view=Scientific+Impact')
  await expect(page.locator('#value')).toContainText('DENIS@Home')
})

test('compute needs displays dated evidence and sampled queue coverage without assigning urgency', async ({
  page,
}) => {
  await page.goto('/?view=Compute+Needs')
  const root = page.locator('#needs')
  await expect(root).toContainText('Compute Need Index · Unrated')
  await expect(root).toContainText('Current compute shortages remain unverified')
  await expect(root.locator('#need-denishome')).toContainText('Reported pause · 2026-03-19')
  await expect(root.locator('#need-boinccentral')).toContainText('Researcher recruitment')
  await root.locator('#needs-period').selectOption('30')
  await expect(root.locator('#needs-status')).toContainText('30-day rolling window')
  await root.locator('#needs-filter').selectOption('appeals')
  await expect(root.locator('tbody tr')).toHaveCount(1)
  await expect(root.locator('tbody tr')).toContainText('GIMPS')
  await page.goto('/?id=denishome')
  await expect(page.locator('main')).toContainText('Reported pause · 2026-03-19')
  await page.goto('/?view=Find+My+Project&system=apple&priority=only&setup=standard')
  await expect(page.locator('#matches')).toContainText('Reported pause · 2026-03-19')
  await page.locator('#matches').getByText('Reported pause · 2026-03-19').click()
  await expect(page.locator('#needs-filter')).toHaveValue('notices')
  await expect(page.locator('#need-denishome')).toContainText('Reported pause')
})

test('expanded Mac application reviews show CPU builds, memory and source evidence', async ({
  page,
}) => {
  await page.goto('/?view=Find+My+Project&system=apple&priority=only&setup=standard')
  await expect(page.locator('#matches')).toContainText('Ramanujan Machine')
  const ramanujan = page.locator('#matches tr').filter({ hasText: 'Ramanujan Machine' })
  await expect(ramanujan).toContainText('blind delta algorithm · 1.03')
  await expect(page.locator('#matches')).not.toContainText('LODA')
  await page.goto('/?view=Find+My+Project&system=intel&priority=only&setup=standard')
  const yoyo = page.locator('#matches tr').filter({ hasText: 'Yoyo@home' })
  await yoyo.locator('summary').click()
  await expect(yoyo).toContainText('20 GB listed RAM')
  await expect(yoyo).toContainText('macOS 10.5+')
  await page.goto('/?id=worldcommunitygrid')
  await page.locator('main details.builds summary').click()
  await expect(page.locator('main')).toContainText('Mapping Cancer Markers · 7.61')
  await expect(page.locator('main')).toContainText('Africa Rainfall Project · 7.32')
  await page.goto('/?id=amicablenumbers')
  await page.locator('main details.builds summary').click()
  await expect(page.locator('main')).toContainText('3.5 GB listed RAM')
  await expect(page.locator('main')).toContainText('4,661,814')
  await expect(page.getByText('Requirements source ↗')).toHaveAttribute(
    'href',
    'https://sech.me/boinc/Amicable/old_news.php',
  )
  await page.goto('/?id=sidockhome')
  await expect(page.locator('main')).toContainText('No macOS version is listed.')
  await page.goto('/?id=loda')
  await expect(page.getByText('Project website ↗')).toHaveAttribute(
    'href',
    'https://github.com/loda-lang/loda-programs',
  )
  await expect(page.getByText('Provisional date ↗')).toBeVisible()
})

test('lifecycle evidence distinguishes development, registration and operational launch', async ({
  page,
}) => {
  await page.goto('/?id=cashome')
  await expect(page.locator('main')).toContainText('Reported launch · 2010-01')
  await expect(page.locator('main')).toContainText('Testing milestone · 2010-06-13')
  await expect(page.locator('main')).toContainText('Operations milestone · 2010-10-20')
  await expect(page.locator('main')).toContainText('2,550 registered users')
  await page.goto('/?id=rnaworld')
  await expect(page.locator('main')).toContainText('Development milestone · 2009-05-21')
  await expect(page.locator('main')).toContainText('Registration milestone · 2010-02-06')
  await expect(page.getByText('Provisional date ↗')).toBeVisible()
  await page.goto('/?id=dockinghome')
  await expect(page.locator('main')).toContainText('Development milestone · 2005')
  await expect(page.locator('main')).toContainText('New task distribution ended · 2014-04-30')
  await expect(page.locator('main')).toContainText('Reported end · 2014-05-23')
  await expect(page.locator('main')).toContainText('6,000 volunteers')
  await page.goto('/?id=malariacontrolproject')
  await expect(page.locator('main')).toContainText('Reported launch · 2006-07')
  await expect(page.locator('main')).toContainText('500 volunteers')
  await page.goto('/?view=Historical+Trends')
  const index = page.getByRole('region', { name: 'Primary records' })
  await expect(index.getByRole('row').filter({ hasText: '2010-10-20' })).toContainText(
    'Operations milestone',
  )
  await expect(index.getByRole('row').filter({ hasText: '2010-02-06' })).toContainText(
    'Registration milestone',
  )
  const register = page.getByRole('region', { name: 'Annual milestones' })
  await page.getByLabel('Date source').selectOption('primary')
  await expect(register.getByRole('link', { name: 'CAS@home', exact: true })).toHaveCount(1)
  await expect(register.getByRole('link', { name: 'RNA World', exact: true })).toHaveCount(0)
})

test('Folding platform reports and historical metrics preserve overlapping windows', async ({
  page,
}) => {
  const stamp = new Date().toISOString()
  const row = (macCpus, url) => ({
    time: stamp,
    url,
    macCpus,
    macCores: macCpus * 2,
    cpus: macCpus + 5,
    cores: macCpus * 2 + 10,
    otherCpus: 0,
  })
  await page.route('**/history.json', (route) =>
    route.fulfill({
      json: [
        {
          time: stamp,
          results: {},
          networks: {
            folding1: row(2, 'https://api.foldingathome.org/os?days=1'),
            folding: row(5, 'https://api.foldingathome.org/os?days=7'),
            folding50: row(20, 'https://api.foldingathome.org/os?days=50'),
          },
        },
      ],
    }),
  )
  await page.goto('/?id=folding#folding-platforms')
  const root = page.locator('#folding-platforms')
  await expect(
    root
      .getByRole('row')
      .filter({ has: page.getByRole('rowheader', { name: 'macOS CPUs', exact: true }) })
      .locator('td'),
  ).toHaveText(['2', '5', '20'])
  await page.goto('/?view=Historical+Trends&project=folding')
  await page.locator('#metric').selectOption('folding1-macCpus')
  await expect(page.locator('#plot h2')).toContainText('macOS CPUs · 1-day activity')
  await expect(page.locator('#plot tbody tr').last().locator('td').last()).toHaveText('2')
  await page.locator('#metric').selectOption('folding50-macCpus')
  await expect(page.locator('#plot h2')).toContainText('macOS CPUs · 50-day activity')
  await expect(page.locator('#plot tbody tr').last().locator('td').last()).toHaveText('20')
})
