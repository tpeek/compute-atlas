# Observation definitions

A platform runs projects. A project coordinates a research effort or distinct volunteer endpoint. Campaigns group questions inside it and applications implement tasks. The registry counts distinct endpoints or named independent searches, including wrappers. It cannot establish a count of independent scientific teams. Categories are editorial. No campaign rows enter totals.

Each history array entry holds UTC run completion and results keyed by project id. Strings record errors. Objects carry the source URL, retrieval time and, when published in the supported format, observed task time. BOINC HTML reports are secondary measurements of moderate confidence. Validation and assimilation count work units. Ready and running count tasks. A work unit may have replicas. Users and hosts are project records with recent credit under local definitions. GFLOPS are source estimates normalized from giga or tera units, never benchmark comparisons. Missing fields are unknown.

Freshness uses task time when present and retrieval otherwise, with a three-hour cutoff. Empty queues cannot establish closure. The rolling log retains up to 2,160 runs. Monthly JSON files preserve older runs by UTC collection time. Replaying the same run never increases the count. A run is a collection attempt, not a distinct source update. A failed full run leaves the deployment unchanged. No raw HTML is republished.

Need remains unrated until sustained demand, reliable dispatch and a dated request establish a resource gap. Assess urgency and alternatives separately. Hardware filtering uses directory support and groups matches by fresh confirmed queues or unconfirmed work. Unconfirmed work includes stale, empty and unavailable queue data. Future-dated or invalid queue readings are excluded from current availability. It makes no performance prediction. Monthly energy equals additional watts times devices times daily hours times 30 divided by 1000. Cost uses the entered tariff.

## Historical comparisons

Choose a rolling 24-hour, 7-day, 30-day or 90-day window. UTC retrieval times determine attempts and failures. For charts, use the source observation timestamp when present and retrieval time otherwise. Keep the final report per timestamp and omit observations outside the window. Show all distinct readings over 24 hours and the final available reading per UTC date for longer ranges. No interpolation. A date without a report contributes no measurement.

Availability is the fraction of distinct queue measurements above zero. It measures sampled availability, not uptime. First-to-last change is 100 times the difference divided by the first reading. It is undefined with fewer than two readings or a zero baseline. A seven-day network series contains overlapping windows. Never sum them. The year register reports known launch and ending dates only. Sparse dates cannot establish the number active in any year.

## Historical series from primary sources

For each archive, sum only the reported dates within a period. The coverage column counts those dates, including explicit zeros. Years and months with no measurements remain absent. Review coverage before comparing totals across periods, especially partial years. Project bibliography counts, model records and returned results measure different activities. See DATA_SOURCES.md for source definitions and limitations.

## Daily queue report

Group BOINC checks by the UTC completion day of the collection run. Only projects checked that day appear. The failure denominator includes every attempted check, even when all fail. Exclude invalid queue values and timestamps outside the interval from less than three hours before retrieval through retrieval itself. Without an upstream timestamp, use retrieval time. For repeated source timestamps within one day keep the last successful eligible reading. The same still-fresh report may appear on either side of midnight. Divide positive readings by distinct eligible readings. Minimum, peak and latest are sampled queue depths, never totals of tasks completed. The rolling chart has a separate observation window and can include older source reports.

Monthly downloads combine the initial project snapshot with the production log by UTC run timestamp. Two early December 28, 2026 collections in that snapshot are absent from the production rolling log. Individual runs can cover different projects. Check the per-project denominators before comparing results.

## Queue changes

The two adjacent windows end at the UTC hour boundary at or before the last rolling collection. Each source hour contributes its last eligible ready count, using retrieval time when the source provides no timestamp. Later retrievals resolve ties. Exclude negative, invalid, future and three-hour-old or older readings at retrieval. Match hours by position in each window. Divide each sum by the same matched count and compute change from unrounded averages. A zero baseline has no percentage. Missing hours never imply zero. The rolling log can be shorter than the requested comparison.

### Multi-computer electricity estimate

For each group, multiply the number of computers by the additional watts per machine and the hours per day. Divide the sum by 1,000 to obtain daily kWh. Apply the shared flat rate to unrounded consumption for 30 and 365 days. This measures the estimated incremental cost of the workload. Cooling, tariffs that vary by hour and hardware wear are excluded. Numbers are examples until edited. Saving is optional and limited to the current browser. Forgetting a plan removes the saved copy and keeps the current inputs editable.

## Project value

The project-value rating represents a volunteer's subjective priority for a project's intended benefit, on a 0–5 scale. Initial preferences favor health (5), biomedical foundations and environment, safety and engineering (4), public tools (3), fundamental discovery (2), and creative work and games (1). Reviewed project purpose takes precedence over the directory's general category. Some directory descriptions indicate a more specific goal. Unspecified or mixed goals have no inherited rating. A personal project rating overrides its goal priority, including zero. Goal priorities and individual preferences are stored only in the browser. The finder uses ratings to order each already eligible hardware and work group. Existing queue and compatibility criteria still apply.

A source link identifies the project's purpose or directory record. Evidence links identify selected documented research findings, methods or project milestones. The evidence register is partial. No rating is a quantitative estimate of lives saved, research quality, chance of success, additional compute needed, or benefit per watt. Publication counts and work queues do not determine ratings.

## Computing need evidence

The Compute Needs view shows 7-, 30- or 90-day rolling BOINC queue coverage and dated project reports. Count each valid source timestamp once, retaining the latest eligible retrieval. Exclude negative or invalid counts, future timestamps, reports at least three hours old at retrieval and observations outside the rolling window. The positive fraction uses unique eligible observations. The failed fraction uses attempted checks in the window. Excluded successful reports have their own count. Sampled days count distinct UTC source dates. Dates with no reports remain unknown. Current ready counts follow the site's three-hour freshness rule. A dated appeal establishes that help was requested on that date. A current shortage requires evidence of continued need, useful additional resources and operational readiness. The Compute Need Index remains unrated.

The source evidence index also records development, testing, registration, formal operations and end of task distribution. Only launch and end dates contribute to annual launch and ending counts. A preliminary test or server setup is not sufficient to establish public launch. Project-specific historical figures use their original reporting scopes, such as participants or equivalent processing time in a test phase.

Folding@home OS activity reports are rolling 1-, 7-, and 50-day source windows. Each series uses its own retrieval timestamps. Historical chart periods select a range of retrieval dates, while the metric label retains the source activity window. The active-device counts reflect the source's classifications. They do not measure distinct volunteers, task supply, CPU efficiency, or architecture eligibility. Missing platform rows remain unknown.
