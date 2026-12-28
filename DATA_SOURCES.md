# Source register

The [BOINC directory](https://boinc.berkeley.edu/projects.php) supplied names, sponsor labels and supported platforms on 28 December 2026. The registry includes directory entries even where activity is uncertain. Descriptions and primary fields are editorial. Check individual source links in public/projects.json. World Community Grid campaigns are examples only.

The hourly adapter uses server_status.php under the monitored project URLs. It checks robots rules first, skips redirects and denied or unreachable policies, limits concurrent workers to six across distinct hosts and retries transient errors once. Review site terms and rate limits before enabling new hosts. Initial failures included DENIS and Rosetta connectivity, LHC robots rules and a LODA redirect. No third-party rankings were imported. BOINCstats, Free-DC and BOINC Synergy coverage remains unverified.

The curated timeline links research records, distributed.net announcements, Berkeley and GIMPS. The 2024 cloud GPU result shows mixed infrastructure in one search. It cannot establish a trend in volunteering. Evidence on AI and hardware costs is incomplete.

## Historical register

The [community list, revision 1393645635](https://en.wikipedia.org/w/index.php?oldid=1393645635) supplies provisional project names, affiliations, launch years and reported end years. Descriptions and classifications are editorial. Archived means recorded in the inactive section, without inferring cause or success. Year-only precision avoids reliance on questionable month and day order. Shared platforms, pilot servers and campaigns are excluded from the expansion. Missing official links remain absent.

## Daily network reports

- [Folding@home OS API](https://api.foldingathome.org/os?days=7) uses the documented seven-day client window. Sum CPUs, cores and GPUs by vendor across returned OS rows, preserving the original device definitions. Retrieval time only. See the [API schema](https://api.foldingathome.org/openapi-spec).
- [GIMPS PrimeNet](https://www.mersenne.org/PrimeNet/) reports active IDs, computers and finished work over one, seven and thirty days. Extract the middle column and retain the UTC report timestamp. Infrastructure may include cloud hardware.

The networks object is sparse. Each source is attempted once per UTC date when history is available. A failed check leaves the last good reading visible, marked stale after 36 hours. Source counts have moderate confidence and cannot be combined with BOINC host totals.

[Leela Chess Zero](https://training.lczero.org/) publishes accounts and games played in the last day. These counts describe the training server and use retrieval time. The [Minecraft@Home report](https://minecraftathome.com/minecrafthome/server_status.php) uses standard BOINC queue fields. Fishtest was excluded from monitoring under its robots rules. WUProp did not return a usable response.

[PrimeNet daily charts](https://www.mersenne.org/primenet/graphs.php) expose dated SVG labels. The initial primenet.json contains 180 dates from July 1 through December 27, 2026. Use the source's daily TFLOP/s estimates and new user counts only. No values were inferred from pixels. New accounts do not measure active volunteers. Each daily update checks the most recent seven dates for revisions, recorded under primeDays with the run time in history.json. The latest report per date wins. Missing or malformed charts leave existing days untouched. The 180-day option applies only to the two daily measures. Archive dates are calendar dates, not real-time measurement timestamps.

At least once per 336 collection runs, retain the entire available PrimeNet chart as a checkpoint so the 180-day view survives rotation of the hourly log.

## Event audit

Each evidence entry in projects.json applies only to its named start, end or pause. Date strings retain the available precision. Record the review date, institution or project URL and a brief interpretation. The SkyNet and DreamLab launches have primary evidence while their ending years remain provisional. Docking reports the announced server retirement date. SETI distribution hibernation does not count as completion. The primary index is available under Historical Trends.

## Independent engine projects

[KataGo](https://katagotraining.org/) reports distinct uploaders, training rows and two types of games during the last 24 hours for kata1. [Grantnet](https://chess.grantnet.us/index/) supplies an instantaneous count of machines, threads and reported million nodes per second for one OpenBench installation. Both adapters run daily. Never combine node rates with floating-point performance, count individual engines as projects or infer volunteer identity across services. Neither adapter collects usernames.
