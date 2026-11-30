# Plant Atlas

Find Canadian plant hardiness zones and explore VASCAN plant names and documented regional status.

<!-- coolcode:guide -->
Start with Halifax's 6b example or choose another community and check its coordinates against Natural Resources Canada's 1991–2020 Canadian hardiness map. Search VASCAN by common or scientific name and choose a province or territory to see recorded establishment status. Hardiness and native status answer different questions, and an unreported status is not evidence of absence.

Enter Butternut to see both its federal Schedule 1 listing and its matched COSEWIC assessment and date. Each listed population retains its own status and label. The saved Ontario Butternut result includes the federal and regional records.
<!-- /coolcode:guide -->

[Read the federal listing and scientific assessment for Butternut in Ontario](https://coolcode.ca/plantatlas/places/butternut-ontario-species-at-risk/).

## Sources and privacy

The hardiness map is Natural Resources Canada's fourth edition, under the Open Government Licence – Canada. Looking up a zone sends the chosen coordinates to its map service. The saved place names and coordinates are from GeoNames under CC BY 4.0. Plant taxonomy and provincial distributions are from Canadensys VASCAN under CC0 1.0; attribution and original citations are retained. Plant searches run in the browser. Source retrieval dates are shown separately from the 1991–2020 climate period.

Federal records come from [SARA Atlas](https://coolcode.ca/saraatlas/), which publishes the Schedule 1 consolidation and uniquely matched Parks Canada COSEWIC assessments. The page displays the edition of the law and the date of each available assessment separately. For matching, `canonical-names.json` uses the VASCAN genus, species, rank and infraspecific epithet for a unique accepted taxon. Hybrids, ambiguous names, synonyms and inexact matches are excluded from automatic display. Searching SARA Atlas remains available. A missing match establishes no conservation status.

## Refresh and publication

Run `python3 scripts/refresh.py` to download the current GeoNames Canadian place archive and VASCAN Darwin Core archive and check the configured sample points against NRCan. For a previously downloaded copy, use `--places /path/CA.zip --vascan /path/vascan.zip`. Validate changes, run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py`. Commit and push `main` to publish. There is no scheduled collector or API key.

## Expand or customize

To add a saved federal record, add an exact scientific name, VASCAN region code, province name, title and permanent slug to `web/federal-examples.json` and run the normal refresh. It retains the source edition, assessment dates and data for each configured example in `web/data/federal-listings.json`. Build offline to regenerate its permanent page and include it in the project sitemap.

Edit `EXAMPLES` in `scripts/refresh.py` to add a saved community, then refresh and build to update the example pages and sitemap. Any place in the imported GeoNames Canadian populated-place catalogue can be searched, and visitors can check any valid coordinates using the live NRCan service. VASCAN contains accepted taxa, common names, synonyms and source-provided regional distribution fields; an absent regional statement remains unknown.
