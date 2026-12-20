# Plant Atlas

Find Canadian plant hardiness zones and explore VASCAN plant names and documented regional status.

<!-- coolcode:guide -->
Start with Halifax's 6b example or choose another community and check its coordinates against Natural Resources Canada's 1991–2020 Canadian hardiness map. Search VASCAN by common or scientific name and choose a province or territory to see recorded establishment status. Hardiness and native status answer different questions, and an unreported status is not evidence of absence.

Enter Butternut to see both its federal Schedule 1 listing and its matched COSEWIC assessment and date. Each listed population retains its own status and label. The saved Ontario Butternut result includes the federal and regional records.

Try red maple in Nova Scotia. Compare each named variety’s status, then follow the links to the Halifax tree inventory or the recorded first bloom. Choose Newfoundland and Labrador to see separately labelled statements for each area where available.
<!-- /coolcode:guide -->

[Read the federal listing and scientific assessment for Butternut in Ontario](https://coolcode.ca/plantatlas/places/butternut-ontario-species-at-risk/).

## Sources and privacy

The hardiness map is Natural Resources Canada's fourth edition, under the Open Government Licence – Canada. Looking up a zone sends the chosen coordinates to its map service. The saved place names and coordinates are from GeoNames under CC BY 4.0. Plant taxonomy and provincial distributions are from Canadensys VASCAN under CC0 1.0; attribution and original citations are retained. Plant searches run in the browser. Source retrieval dates are shown separately from the 1991–2020 climate period.

Federal records come from [SARA Atlas](https://coolcode.ca/saraatlas/), which publishes the Schedule 1 consolidation and uniquely matched Parks Canada COSEWIC assessments. The page displays the edition of the law and the date of each available assessment separately. For matching, `canonical-names.json` uses the VASCAN genus, species, rank and infraspecific epithet for a unique accepted taxon. Hybrids, ambiguous names, synonyms and inexact matches are excluded from automatic display. Searching SARA Atlas remains available. A missing match establishes no conservation status.

## Refresh and publication

GitHub Actions checks the GeoNames Canadian place archive, VASCAN Darwin Core archive, NRCan example points and saved federal records monthly. Run **Browser tool · Check and publish** on `main` to check sooner. The workflow tests the new data and publishes it only after the full check succeeds. A failed source or missing zone example leaves the prior bundle online. The separate schedule guard can re-enable the collector after inactivity. No API key is required.

`web/data/metadata.json` records the successful live check as `checked_at` and the VASCAN publication date from the downloaded archive as `vascan_edition`. The NRCan map's 1991–2020 climate period is separate. For a local import run `python3 scripts/refresh.py`. To reproduce a prior edition, add `--places /path/CA.zip --vascan /path/vascan.zip`. Imports using local archives omit `checked_at`. Validate changes with `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py` before committing.

## Explore the same species

The species view checks the accepted VASCAN ID, scientific name and region together. It matches against the public files `/canopycensus/data/tree-species.json` and `/springclock/data/plant-links.json` in the browser. A link carries a botanical selection and destination filters. No coordinates or private search terms travel with it. A municipal planting cannot prove native status, and province-wide observations cannot date a particular tree.

VASCAN supplies distinct Canadian localities for Newfoundland and Labrador with blank location IDs. The importer keeps each area, citation and status under the NL selection, checks all 14 areas, and stops on an unknown Canadian jurisdiction. When only finer ranks have statements, the app displays them under their own VASCAN names.

## Expand or customize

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
