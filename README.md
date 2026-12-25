# Plant Atlas

Find Canadian plant hardiness zones and explore VASCAN plant names and documented regional status.

<!-- coolcode:guide -->
Victoria’s Gonzales station recorded 14 days at or below freezing in both 2014 and 2016. Switch from **Cold days** to **Longest stretch** to see why one year had 60 more consecutive days above zero. Tap February 24 to check the two lows, or compare Winnipeg’s two calendars.

Start with Halifax's 6b example or choose another community and check its coordinates against Natural Resources Canada's 1991–2020 Canadian hardiness map. Search VASCAN by common or scientific name and choose a province or territory to see recorded establishment status. Hardiness and native status answer different questions, and an unreported status is not evidence of absence.

Enter Butternut to see both its federal Schedule 1 listing and its matched COSEWIC assessment and date. Each listed population retains its own status and label. The saved Ontario Butternut result includes the federal and regional records.

Try red maple in Nova Scotia. Compare each named variety’s status, then follow the links to the Halifax tree inventory or the recorded first bloom. Choose Newfoundland and Labrador to see separately labelled statements for each area where available.

In Seed to frost, try the 65-day and 85-day tomatoes in Fort Langley and Halifax. Move the August 1 transplant back one week. Open the year table to see which seasons had missing days. Print the planner or read a packet on your device.
<!-- /coolcode:guide -->

[Read the federal listing and scientific assessment for Butternut in Ontario](https://coolcode.ca/plantatlas/places/butternut-ontario-species-at-risk/).

## Sources and privacy

The hardiness map is Natural Resources Canada's fourth edition, under the Open Government Licence – Canada. Looking up a zone sends the chosen coordinates to its map service. The saved place names and coordinates are from GeoNames under CC BY 4.0. Plant taxonomy and provincial distributions are from Canadensys VASCAN under CC0 1.0; attribution and original citations are retained. Plant searches run in the browser. Source retrieval dates are shown separately from the 1991–2020 climate period.

Federal records come from [SARA Atlas](https://coolcode.ca/saraatlas/), which publishes the Schedule 1 consolidation and uniquely matched Parks Canada COSEWIC assessments. The page displays the edition of the law and the date of each available assessment separately. For matching, `canonical-names.json` uses the VASCAN genus, species, rank and infraspecific epithet for a unique accepted taxon. Hybrids, ambiguous names, synonyms and inexact matches are excluded from automatic display. Searching SARA Atlas remains available. A missing match establishes no conservation status.

## Where did the cold days go?

[Compare Victoria in 2014 and 2016](https://coolcode.ca/plantatlas/?thaw=1018611.2014-1018611.2016#thaw). A cold day means a station’s local daily minimum air temperature was at or below 0°C. At Victoria Gonzales CS the longest uninterrupted stretch above 0°C in 2014 ran from February 25 to November 28 (277 days). In 2016 it ran from January 4 to December 5 (337 days including leap day). February 24 gives one clue, with lows of −0.2°C and 6.4°C. ECCC flagged two and three daily lows respectively as estimated. All five were above zero.

Try [Winnipeg The Forks](https://coolcode.ca/plantatlas/?thaw=5023262.2006-5023262.2008#thaw). Both 2006 and 2008 had 176 cold days, with May 11 the last before summer. The longest stretches started on May 12 but ended October 9 and October 25 respectively, a difference of 16 days.

The calendar uses the same ECCC edition as Seed to frost. The 2006–2025 file has 99 complete station-years and 27 pairs with equal cold-day counts. Every local date must have a finite minimum. A missing day excludes the entire year. We include ECCC estimates and flag them on inspection. The calendar stops at year-end, even when a stretch continues into the next year. A tied maximum highlights the earliest run. A square represents one date. Read each month from top to bottom. The slider aligns calendar dates across years and marks February 29 unavailable in ordinary years. This comparison measures station air temperatures, not frost at ground level, crop maturity or a forecast.

## Seed to frost

This planner uses ECCC [daily climate observations](https://api.weather.gc.ca/collections/climate-daily?f=html). Contains information licenced under the [Data Server End-use Licence of Environment and Climate Change Canada](https://eccc-msc.github.io/open-data/en/licence/). This independent analysis is an adaptation of the station records. No government endorsement is implied.

The fixed 2006–2025 extract covers 20 named stations across all provinces and territories, retrieved 2026-12-21. The station link opens the federal query. Each station in [the local file](web/seasons-2006-2025.json) retains the climate identifier, original name, source URL, response timestamp, SHA-256, minimum temperature in °C for each local calendar date and zero-based indices of ECCC estimates flagged E. Gaps remain null. The optional community lookup is separate.

- The start is day zero. For an August 1 transplant, day 65 is October 5 and day 85 is October 25. Both endpoints count. A minimum at or below 0 °C on the target date means the variety did not finish before that freeze.
- Each station uses only years with complete records from the start through the longer interval. The default has just 4 usable years at Fort Langley and 6 at Halifax Stanfield. Consider other nearby stations to see how much coverage and results vary. Never combine counts across the two stations.
- February 29 starts use leap years only. A window can cross New Year if both years are present. These are station observations. Differences in garden microclimate, heat requirements, variety and packet instructions can change actual ripening.
- The optional packet reader uses [Tesseract.js and its English model](web/cc-lens/NOTICE.txt) on this device. Images, crops and packet text stay in the tab. Check the recognized numbers and confirm the starting convention before applying. A single number updates A only. An interval sets A and B to its endpoints. Manual entry always works.

## Refresh and publication

GitHub Actions checks the GeoNames Canadian place archive, VASCAN Darwin Core archive, NRCan example points and saved federal records monthly. Run **Browser tool · Check and publish** on `main` to check sooner. The workflow tests the new data and publishes it only after the full check succeeds. A failed source or missing zone example leaves the prior bundle online. The separate schedule guard can re-enable the collector after inactivity. No API key is required.

`web/data/metadata.json` records the successful live check as `checked_at` and the VASCAN publication date from the downloaded archive as `vascan_edition`. The NRCan map's 1991–2020 climate period is separate. For a local import run `python3 scripts/refresh.py`. To reproduce a prior edition, add `--places /path/CA.zip --vascan /path/vascan.zip`. Imports using local archives omit `checked_at`. Validate changes with `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` before committing.

## Explore the same species

The species view checks the accepted VASCAN ID, scientific name and region together. It matches against the public files `/canopycensus/data/tree-species.json` and `/springclock/data/plant-links.json` in the browser. A link carries a botanical selection and destination filters. No coordinates or private search terms travel with it. A municipal planting cannot prove native status, and province-wide observations cannot date a particular tree.

VASCAN supplies distinct Canadian localities for Newfoundland and Labrador with blank location IDs. The importer keeps each area, citation and status under the NL selection, checks all 14 areas, and stops on an unknown Canadian jurisdiction. When only finer ranks have statements, the app displays them under their own VASCAN names.

## Expand or customize

For the paired calendars, edit the default and optional shortcuts in [thaw-presets.mjs](web/thaw-presets.mjs). Use the two station identifiers followed by a period and year, separated by a hyphen, in ascending identifier/year order. The menu includes every qualifying pair even without a shortcut. Links use `thaw` for the pair, optional `show=count` for totals and optional `day` for MMDD. An unavailable pair shows a warning and the default or first available pair. Recheck the source rows and guide examples before replacing this edition. Run the checks under Refresh and publication before pushing to main.

To refresh this edition manually, run `python3 scripts/seasons.py` or add `--cache /path/to/responses` for unmodified `<climate id>.json` responses. Add stations to [the station list](scripts/seasons.json) using the ECCC climate identifier. Check nearby station locations and sample coverage first. The importer rejects duplicate dates, unexpected flags, changes of station identity, truncated responses and histories with fewer than half the days observed. When changing the years, update the versioned URL in `web/seed.mjs`, tests and date labels. Run the normal offline checks above. This extract is independent of the monthly workflow. Commit the reviewed files and publish through the existing main branch workflow.

To add a saved federal record, add an exact scientific name, VASCAN region code, province name, title and permanent slug to `web/federal-examples.json` and run the normal refresh. It retains the source edition, assessment dates and data for each configured example in `web/data/federal-listings.json`. Build offline to regenerate its permanent page and include it in the project sitemap.

Edit `EXAMPLES` in `scripts/refresh.py` to add a saved community, then refresh and build to update the example pages and sitemap. Any place in the imported GeoNames Canadian populated-place catalogue can be searched, and visitors can check any valid coordinates using the live NRCan service. VASCAN contains accepted taxa, common names, synonyms and source-provided regional distribution fields; an absent regional statement remains unknown.

### Navigation on subpages

Keep the CoolCode tool home link and search on independently opened records
and guides. Pages without the shared layout use `/assets/tool-finder.js` alone,
which adds no visit counter. After editing a template, run
`python3 scripts/build.py` and publish through the existing main branch
workflow. Check a nested page on CoolCode after deployment.

## Moving between lookups

Selecting a community sends its point to the NRCan service. Use the link below
the result to carry its province or territory into the plant lookup. The two
searches stay independent until you choose that link. Editing the community
clears the previous point, and editing coordinates clears the old place name.
Plant name results are paged locally in groups of 20. Paging keeps the region
and search text, including when the last group has fewer records.

## Browser download size

The browser copy shares repeated geographic labels and citations across plants. Each species retains its complete distribution and source notes. The complete public JSON keeps its address and is the fallback when streaming decompression or the smaller copy is unavailable. No new service is needed.

Run `python3 scripts/build.py` to regenerate the browser copies. The build compares gzip sizes and warns if an optimized file exceeds 950,000 bytes. This is a project performance target. After building, run `node tests/check-downloads.mjs` to compare every decoded field with the original and exercise fallback responses.
