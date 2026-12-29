# Compute Atlas

Explore volunteer computing projects, scientific results and available work worldwide.

## Development

Use Node 22.22.2 (or a version matching the engines field in package.json). Install with `npm ci --ignore-scripts`, then run
`npx playwright install chromium firefox webkit` once per Playwright version.
Run `npm run dev` and open [the preview](http://127.0.0.1:48312). Override
the preview and test ports independently with PORT and TEST_PORT.

Edit public/ directly. The server supports nested directory indexes, scripts,
styles, images, fonts, media and JSON. Use external scripts and styles under
the [sample security policy](tools/headers.js).

## Google Search Console for public sites

Skip this for private projects and previews. Once the production URL is stable:

1. Add a URL-prefix property in [Search Console](https://search.google.com/search-console/).
   Include HTTPS and the full deployment path, such as `https://owner.github.io/project/`.
2. Choose [HTML tag verification](https://support.google.com/webmasters/answer/9008080).
   Copy the tag Google provides for this property into the `<head>` of `public/index.html`.
   Deploy, confirm the tag appears in the live page source, then click **Verify**.
   Keep it in place. Never copy a tag from a different project.
3. Create `public/sitemap.xml` with [absolute canonical URLs](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
   for public pages. Deploy it and confirm the production URL returns HTTP 200 and XML.
   In **Sitemaps**, enter `sitemap.xml` after the displayed prefix and submit once.
4. Check [the report](https://support.google.com/webmasters/answer/7451001) for **Success**,
   the last read date and discovered pages. If Google reports **Couldn't fetch**, run
   **URL Inspection → Test live URL** on the full sitemap URL and check crawl access
   and page fetch. Inspect individual page URLs separately to confirm indexing.

Update the sitemap when public URLs change. Record the production property and sitemap
in this README so maintainers can find them.

## Verification

| Command             | Scope                                                                 |
| ------------------- | --------------------------------------------------------------------- |
| npm run check       | Lint, Node coverage, dependency audit and all required browser checks |
| npm run lint        | ESLint, Stylelint, HTML validation and Prettier                       |
| npm run format      | Apply formatting                                                      |
| npm test            | Node tests                                                            |
| npm run test:e2e    | Three browser engines, including Chromium load budgets                |
| npm run test:a11y   | Axe, forced colors and text scaling at two widths                     |
| npm run test:visual | Advisory comparison against local baselines                           |

Run `npm run test:visual -- --update-snapshots` on the unchanged base before editing.
Compare with the same browser version and OS. Pull requests generate home page
baselines from the base commit at 375 and 1280 pixels. Review any differences
in the visual artifact. Snapshots stay local.

Every HTML file is discovered by tests/pages.js. Add journeys under tests/browser
and interactive states under tests/accessibility. Initial load budgets per page
are 30 requests, 1 MiB of decoded resources and 200 KiB of scripts. Adjust
[the budgets](tests/browser/performance.spec.js) deliberately. Browser reports include
initial script function usage, load sizes, scans and failure diagnostics for seven days.
Node coverage appears in the Actions summary.

See the [accessibility plan](ACCESSIBILITY-PLAN.md), [security settings](SECURITY.md)
and [roadmap](ROADMAP.md).

## Observatory operations

[Public dashboard](https://distributed-computing.tylerpeek.com/) · [Source register](DATA_SOURCES.md) · [Definitions](METHODOLOGY.md) · [Backlog](ROADMAP.md)

The site uses the starter's native modules and static assets. Download projects.json and history.json relative to the live site for the registry and rolling log. Main contains a seed snapshot. Run `python3 tools/observe.py` with Python 3.11+ and curl to refresh locally, then `python3 -m unittest discover -s tests`. Use only reviewed registry data. Lucide and Inter licenses ship in public.

Choose GitHub Actions as the Pages source. The Observatory workflow publishes on main pushes and collects hourly or on manual dispatch. It restores the observations branch, validates the rolling log and pushes new snapshots separately from code. Inspect run logs for failures. To roll back presentation changes revert the change through a PR. Keep archive commits intact. As data grows prefer compressed monthly JSON partitions for static delivery and DuckDB for offline analysis over hosting a database.

After a local refresh run `python3 tools/recent.py` to update the compact overview dataset. Pages runs this automatically. The latest attempt and last valid reading per source are retained for fast loading. Project and trend pages read the full rolling history. Daily independent reports are logged separately from hourly BOINC results.

Run `python3 tools/archives.py` for due source updates. The observations branch persists archives.json alongside history.json. Source archives appear in Historical Trends with annual summaries, monthly drilldown for daily series and permanent links. The site's committed JSON is a bootstrap snapshot. Live observations take precedence during deployment.

Run `python3 tools/months.py` after collection to rebuild the [monthly index](https://distributed-computing.tylerpeek.com/months/index.json). The observations branch retains month files across rolling log rotation. Each file contains the same run objects as history.json.

Run `python3 tools/queue_daily.py` after updating months. It rebuilds daily/YYYY-MM.json from raw monthly files for the Daily queue report in Historical Trends.

The existing `python3 tools/archives.py` command also maintains public/citations.json. The observations branch retains this file. The Scientific Impact view loads it separately from the reviewed results.

Run `python3 tools/probes.py` to check the weekly RIPEstat archive when due. The observations branch persists public/probes.json alongside the other datasets.
