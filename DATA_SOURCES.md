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

## Source archives

Download [archives.json](https://distributed-computing.tylerpeek.com/archives.json) or open [historical trends](https://distributed-computing.tylerpeek.com/?view=Historical+Trends&archive=worldcommunitygrid). Each series has a source URL, initial retrieval start, latest successful retrieval time, initial page count and a date-to-count map. After automated collection, attempt and failed describe the latest refresh. Confidence is moderate because official listings may be incomplete or revised. Each count uses its own unit.

- [World Community Grid](https://www.worldcommunitygrid.org/stat/viewGlobalHistory.do?numRecordsPerPage=365) publishes daily results returned. The December 2026 import used all 22 pages, adding pageNum for subsequent pages. Exclude 51 dates before the November 16, 2004 public launch, and exclude the unfinished UTC day. Do not interpret these counts as publications, tasks awaiting dispatch or unique work units.
- [Folding@home](https://www.foldingathome.org/science/papers) lists publications and related work by year. Normalize title text using Unicode NFKC, case folding and alphanumeric filtering, then count each key under the earliest year listed. Identical titles may merge different works and variants may still duplicate them. The listed year can be incomplete. No causal attribution or citation impact is inferred.
- [KataGo](https://katagotraining.org/api/networks-for-elo/?run__name=kata1) supplies the rating graph records. Count distinct names by UTC creation date. This includes an initial random baseline and may differ from counts of trained models.
- [Leela Chess Zero](https://training.lczero.org/networks/?show_all=1) lists numbered networks. Count each identifier once across pages, preserving UTC dates. During pagination discard the earliest partial boundary and the current day. Only the index metadata is used.

The job checks the publication archive weekly and the other series daily. On subsequent runs World Community Grid refreshes the newest page, Leela refreshes the newest complete dates on its first page, and KataGo and Folding refresh the full source. A long interruption could leave gaps beyond the newest page. Missing observations stay absent. Previously stored values survive invalid reports.

## Processor preferences

The December 28, 2026 BOINC directory snapshot supplies per-platform build descriptions. Classify a project as CPU only listed when a CPU build is listed and no GPU builds are listed anywhere. This is a catalog classification, not a performance claim or a guarantee about future applications. Project application records take precedence. For example, World Community Grid lists GPU builds in its own application catalog. Missing support remains unknown. The two Mac filters use explicit arm64-apple-darwin and Mac OS X 64-bit CPU records respectively, without inferring translation support. The generic Mac OS option includes older listings. A positive project queue may still lack compatible tasks. Hardware metadata is reviewed manually.

BOINC Central now uses the same monitored status endpoint as other BOINC projects. LODA is excluded from recommendations following its shutdown announcement.

### Discovery dates and completed searches

[GIMPS history](https://www.mersenne.org/various/history.php) supplies discovery dates beginning with the 35th known Mersenne prime. The weekly collector checks contiguous discovery numbers, groups by reported calendar date and preserves the previous archive on failure. Discovery order can differ from exponent order. PrimeNet activity remains separate.

[distributed.net news](https://www.distributed.net/News) documents OGR-24 through OGR-28 completion and the start of OGR-25 distribution. The July 2000 restart refers to the broader effort and is excluded as an individual launch date.

### Climateprediction.net

[Oxford’s project history](https://climateprediction.net/history) distinguishes the full public launch on September 12, 2003 from earlier development and the later BOINC transition. The weekly [bibliography](https://climateprediction.net/publications) series counts citation paragraphs within each year, including background material and conference presentations. It retains the source’s year grouping and can include duplicate works. Do not combine these totals with normalized Folding@home titles.

### Date precision

The annual register filters each launch and ending independently. A project announcement can establish a year without establishing an exact day. Fishtest and Rosetta@home retain year precision. Universe@Home uses the year of the research ending, separate from server maintenance. The register excludes distribution pauses, which remain in the primary records table. Project entries link to the source for each reviewed date.

### Reviewed scientific results

Scientific Impact highlights selected results tied to specific projects by the paper or its abstract. The publication year can differ from the observation year. DOI links identify the paper. See [the climate ensemble](https://www.nature.com/articles/nature03301), [the Arecibo pulsar](https://pubmed.ncbi.nlm.nih.gov/20705813/) and [the Folding@home simulations](https://pubmed.ncbi.nlm.nih.gov/34031561/). The project bibliographies have broader inclusion criteria.

### Searchable bibliography index

The [reference download](https://distributed-computing.tylerpeek.com/citations.json) lists titles and identifiers from [Folding@home](https://www.foldingathome.org/science/papers) and [Oxford](https://climateprediction.net/publications). Only recognizable PubMed and DOI references enter search. Each source retains the earliest listed year per identifier. Different identifiers can refer to the same work. The history charts count titles or citation paragraphs and include entries without identifiers. The index is a discovery aid. Only manually reviewed material enters the selected results above it.

Collection reuses the weekly archive requests. Missing indexes, empty responses or losses exceeding five percent preserve prior records and surface a warning. The index does not check publisher availability or verify each attribution.

### Completed Go training

[Leela Zero’s final training server](https://zero.sjeng.org/) lists 288 numbered network uploads across 239 calendar dates. The closed snapshot counts the seed and each subsequent model once. The collector validates identifiers 0 through 287 and the date range before import. The project stopped distributed training on February 15, 2021. The first listed upload on November 10, 2017 establishes archive coverage only. The displayed dates retain source precision without assuming a time zone. This snapshot is exempt from recurring requests and freshness warnings. Leela Chess Zero has its own independent collector.

### RIPE Atlas

[RIPE NCC](https://stat.ripe.net/docs/data-api/api-endpoints/atlas-probe-deployment) provides country-level probe deployment histories. The [weekly download](https://distributed-computing.tylerpeek.com/probes.json) uses only the connected count from each dated aggregate. No individual probe or host details are collected. The three-country sample covers Japan, the Netherlands and the United States. These are illustrative series, with no claim of geographic representativeness. RIPE Atlas measures connectivity through distributed probes, a distinct contribution from spare CPU cycles. The [official launch](https://labs.ripe.net/author/stephen_strowes/ipv6-launchiversary-the-view-from-ripe-atlas-and-k-root/) predates the series.

For each calendar month or year divide the sum of reported connected counts by the number of reported dates. Never fill gaps. The source can lag retrieval and coverage varies considerably. Reject duplicates, invalid counts, mismatched date sets or loss of previous dates and retain the last verified snapshot.

### Mac application evidence

The Finder records a reviewed subset of the application listings for [BOINC Central](https://boinc.berkeley.edu/central/apps.php?avid=106), [DENIS](https://denis.usj.es/denisathome/apps.php), [Asteroids](https://asteroidsathome.net/boinc/apps.php), [RNA World](https://www.rnaworld.de/rnaworld/apps.php) and [Rosetta](https://boinc.bakerlab.org/rosetta/apps.php). BOINC Central reports the internal version number 125 on its ARM record. Other versions retain the public listing format. DENIS entries cover selected non-beta applications. Intel records require explicit 64-bit evidence. The runtime filter requires a reviewed build for that architecture without a Docker or VirtualBox designation. Other applications on the same project may have additional requirements. No local installation tests were performed.

Electric Sheep uses the founder’s account for its start year. SheepIt totals link individually to project announcements. These cumulative thresholds have no implied launch date, interpolation or current work estimate.

The project announcements for BOINC Central and DENIS, the SiDock team's PaCT paper and MLC@Home's workshop slides and shutdown notice replace provisional event dates. SheepIt announcements from July 2018, November 2020 and January 2022 extend the cumulative frame register.

[SheepIt dashboard](https://api.sheepit-renderfarm.com/api/v9/stats/dashboard) provides a daily retrieval snapshot of connected render clients, active projects, processing and remaining frames, reported frames per hour and cumulative frames and projects. The same endpoint provides dated render-time totals in months. Save exact tenths of render-months in archives.json, exclude the UTC retrieval date, retain previously acquired dates and display totals in months. This is accumulated rendering time across participants. The source does not specify its date time zone. Undated dashboard history arrays are excluded.

Project value uses the registry's research descriptions as provisional goal classifications. Seven purpose statements were checked directly against [DENIS](https://denis.usj.es/denisathome/about.php), [Folding@home](https://foldingathome.org/diseases/?lng=en-GB), [SiDock@home](https://www.sidock.si/sidock/), [Rosetta@home](https://boinc.bakerlab.org/rosetta/), [World Community Grid](https://www.worldcommunitygrid.org/about/about.s), [GIMPS](https://www.mersenne.org/), and [Climateprediction.net](https://climateprediction.net/). The evidence links include the [DENIS simulation methods paper](https://doi.org/10.1371/journal.pone.0205568) and the [World Community Grid cancer marker progress report](https://www.worldcommunitygrid.org/about_us/article.s?articleId=724). These establish research purpose and documented work. They do not establish the expected real-world benefit of an extra volunteer computation.

## Dated computing and project reports

The compute needs evidence register records six primary project announcements. DENIS reported a research break on March 19, 2026. BOINC Central reported completed campaigns and researcher recruitment on March 24, 2026. SiDock reported restoration on July 20, 2026. The June 2026 Mapping Cancer Markers report describes research progress and returned results. The March 4, 2025 Rosetta announcement describes research direction. GIMPS appealed for contributors to verify results on September 4, 2026. Review date: December 31, 2026. Source URLs are linked individually. These dated reports have no automatic expiry or implied current shortage.

December 31, 2026 application audit. [Ramanujan Machine](https://rnma.xyz/boinc/apps.php) lists blind delta algorithm 1.03 for Mac ARM. [Yoyo@home](https://www.rechenkraft.net/yoyo/apps.php) lists three Intel 64-bit Mac ECM variants, including a 20 GB RAM variant. [NumberFields@home](https://numberfields.asu.edu/NumberFields/apps.php) lists Decics - Passiflora 0.70 for both architectures. [Amicable Numbers](https://sech.me/boinc/Amicable/apps.php?app_id=6) lists CPU and GPU versions of its renewed search, with the CPU memory requirement published in its [news archive](https://sech.me/boinc/Amicable/old_news.php). [World Community Grid's application XML](https://www.worldcommunitygrid.org/boinc/apps.php) lists two Intel CPU campaign versions and Intel GPU versions for OpenPandemics. Review selects CPU builds only. The catalog does not verify application-level queue availability, minimum macOS when absent, or successful installation.

LODA's former BOINC domain redirects to unrelated content. Keep the [preserved program repository](https://github.com/loda-lang/loda-programs) as the project link. Its retirement year remains provisional based on the [BOINC Synergy project history](https://www.boincsynergy.ca/wiki/LODA); the archived original announcement was unavailable during this review.

[SiDock@home's current application catalog](https://www.sidock.si/sidock/apps.php) was also reviewed. CurieMarieDock 1.00 lists Windows and Linux CPU applications, with no macOS application in the reviewed catalog.

January 1, 2027 lifecycle audit. The [IHEP announcement](https://www.ihep.cas.cn/xwdt2022/gnxw/hotnews/2010/202105/t20210518_6019403.html) distinguishes CAS@home's January 2010 project launch, June 13 tests and October 20 formal operations; the October 22 report also records 2,550 registered users. [RNA World's news archive](https://www.rnaworld.de/rnaworld/old_news.php) records server setup in May 2009 and a temporary opening of registration in February 2010. The exact launch remains provisional. [NumberFields@home's early project discussion](https://numberfields.asu.edu/NumberFields/forum_thread.php?id=1) confirms volunteer operations during 2011. [CERN's public release](https://home.cern/putting-your-computer-to-work-to-fight-against-malaria-in-africa/) dates the MalariaControl.net public launch to July 2006 and reports test-phase participation and processing time. The Docking@Home project lead's [CV](https://lerner.udel.edu/wp-content/uploads/Michela_Taufer_CV.pdf#page=22), [beta preparation post](https://docking.cis.udel.edu/~docking/docking.cis.udel.edu/community/forum/thread1d56.html?id=323), [retirement announcement](https://docking.gcl.cis.udel.edu/~docking/docking.gcl.cis.udel.edu/community/forum/threada4e9.html?id=336) and [2009 university report](https://www1.udel.edu/udaily/2009/jun/showcases060809.html) document development, beta preparation, end of dispatch and volunteer participation. The 2005 development date does not replace the provisional volunteer launch year.

Folding@home's [public API specification](https://api.foldingathome.org/openapi-spec) documents the operating-system activity endpoint and supported windows. Daily collection now records independently retrieved [one-day](https://api.foldingathome.org/os?days=1), [seven-day](https://api.foldingathome.org/os?days=7), and [fifty-day](https://api.foldingathome.org/os?days=50) snapshots. Aggregate published CPU and core counts by OS, combine Windows and Win64, preserve unrecognized platform counts as other reported CPUs, and leave missing OS rows unknown. The API's macOSX row does not separate Apple silicon from Intel. These overlapping active-device windows are never summed. Older seven-day totals do not have an OS breakdown.
