# Plant Atlas

Find Canadian plant hardiness zones and explore VASCAN plant names and documented regional status.

<!-- coolcode:guide -->
Start with Halifax's 6b example or choose another community and check its coordinates against Natural Resources Canada's 1991–2020 Canadian hardiness map. Search VASCAN by common or scientific name and choose a province or territory to see recorded establishment status. Hardiness and native status answer different questions, and an unreported status is not evidence of absence.

Plant results link to Schedule 1. A unique scientific name can have several legally listed populations, so each matching legal entry keeps its population label.
<!-- /coolcode:guide -->

## Sources and privacy

The hardiness map is Natural Resources Canada's fourth edition, under the Open Government Licence – Canada. Looking up a zone sends the chosen coordinates to its map service. The saved place names and coordinates are from GeoNames under CC BY 4.0. Plant taxonomy and provincial distributions are from Canadensys VASCAN under CC0 1.0; attribution and original citations are retained. Plant searches run in the browser. Source retrieval dates are shown separately from the 1991–2020 climate period.

## Refresh and publication

Run `python3 scripts/refresh.py` to download the current GeoNames Canadian place archive and VASCAN Darwin Core archive and check the configured sample points against NRCan. For a previously downloaded copy, use `--places /path/CA.zip --vascan /path/vascan.zip`. Validate changes, run `node --test tests/*.test.mjs`, `python3 -m unittest discover -s tests -v`, `python3 scripts/build.py` and `python3 tests/browser_smoke.py`. Commit and push `main` to publish. There is no scheduled collector or API key.

## Expand or customize

Edit `EXAMPLES` in `scripts/refresh.py` to add a saved community, then refresh and build to update the example pages and sitemap. Any place in the imported GeoNames Canadian populated-place catalogue can be searched, and visitors can check any valid coordinates using the live NRCan service. VASCAN contains accepted taxa, common names, synonyms and source-provided regional distribution fields; an absent regional statement remains unknown.
