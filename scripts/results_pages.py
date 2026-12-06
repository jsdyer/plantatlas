"""Build source-backed hardiness and plant examples for search."""
from html import escape
import json
from pathlib import Path
import re
import unicodedata
from urllib.parse import urlencode
import xml.etree.ElementTree as ET


def slugify(value):
    value = unicodedata.normalize("NFKD", value).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", value).strip("-")


def page(title, url, content):
    return f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} · CoolCode</title><meta name="description" content="{escape(title, quote=True)} using Canadian public data."><link rel="canonical" href="{url}"><link rel="stylesheet" href="../../style.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head><body data-tool-id="plantatlas"><header><a href="https://coolcode.ca/">CoolCode.ca</a><a href="../../">Plant Atlas</a></header><main><h1>{escape(title)}</h1>{content}<p>No CoolCode account · No ads · <a href="/about/#our-commitments">How CoolCode works</a></p></main></body></html>'''


def write_federal_examples(data, directory, plants, tool):
    config = json.loads((data.parent / 'federal-examples.json').read_text())
    saved = json.loads((data / 'federal-listings.json').read_text())
    names = json.loads((data / 'canonical-names.json').read_text())
    entries = []
    for example in config:
        scientific, province = example['scientific'], example['province']
        plant, = (p for p in plants if names.get(p['id']) == scientific)
        region = [r for r in plant['distribution'] if r['province'] == province]
        local = ''.join('<li>' + escape(' · '.join(filter(None, [r['occurrence'], r['establishment'], r['remarks']]))) +
                        '</li>' for r in region)
        rows = saved['species'][scientific]
        headings = ['Listed name', 'Population or designation', 'Federal Schedule 1 status', 'COSEWIC assessment', 'Assessment date']
        cells = ''.join('<tr>' + ''.join('<td>' + escape(value) + '</td>' for value in
                        (row[0], row[4], row[1], row[5] or 'No uniquely matched assessment', row[6] or 'Unavailable')) +
                        '</tr>' for row in rows)
        table = ('<div style="overflow-x:auto"><table><thead><tr>' +
                 ''.join('<th scope="col">' + label + '</th>' for label in headings) +
                 '</tr></thead><tbody>' + cells + '</tbody></table></div>') if rows else '<p>No matching listing in this edition.</p>'
        slug = example['slug']
        if slug != slugify(slug):
            raise ValueError('Invalid saved federal example slug')
        title = example['title']
        query = urlencode({'plant':scientific, 'province':province})
        federal_query = urlencode({'q':scientific})
        details = (f'<p><i>{escape(plant["name"])}</i> · {escape(example["province_name"])}</p>'
                   '<h2>Federal listing and scientific assessment</h2>' + table +
                   f'<p>{escape(saved["period"])}. SARA Atlas checked its legal and assessment sources '
                   f'{escape(saved["source_checked_at"][:10])}. The Schedule 1 status applies to the federally listed taxon or population. '
                   'The assessment date belongs to COSEWIC.</p>'
                   f'<h2>VASCAN records in {escape(example["province_name"])}</h2>' +
                   ('<ul>' + local + '</ul>' if local else '<p>No regional statement in the saved VASCAN data.</p>') +
                   f'<p><a href="https://data.canadensys.net/vascan/taxon/{escape(plant["id"])}">VASCAN distribution and citations</a> · '
                   f'<a href="../../?{escape(query)}">Explore this plant in Plant Atlas</a></p>'
                   f'<p><a href="/saraatlas/?{escape(federal_query)}">Look up this scientific name in SARA Atlas</a> · '
                   '<a href="https://laws-lois.justice.gc.ca/eng/acts/S-15.3/FullText.html">Species at Risk Act, Schedule 1</a> · '
                   '<a href="https://parks.canada.ca/nature/science/especes-species/ewb-bwe/rapprts-reports">Parks Canada assessment export</a></p>')
        destination = directory / slug
        destination.mkdir()
        url = f'https://coolcode.ca/{tool["id"]}/places/{slug}/'
        (destination / 'index.html').write_text(page(title, url, details))
        entries.append((slug, title, url))
    return entries


def build_results(root, stage, tool):
    data = root / "web/data"
    if not (data / "zones.json").exists():
        return ""
    zones = json.loads((data / "zones.json").read_text(encoding="utf-8"))
    plants = json.loads((data / "plants.json").read_text(encoding="utf-8"))
    metadata = json.loads((data / "metadata.json").read_text(encoding="utf-8"))
    directory = stage / "places"
    directory.mkdir(exist_ok=True)
    entries = []
    for zone in zones:
        name = f'{zone["n"]}, {zone["p"]}'
        slug = slugify(zone["n"] + "-" + zone["p"] + "-planting-zone")
        title = f'Plant hardiness zone for {name}'
        query = urlencode({"place": name, "lat": zone["lat"], "lon": zone["lon"]})
        content = f'''<p><strong>Canadian zone {escape(str(zone["zone"]))}</strong> for the mapped community point at {zone["lat"]}, {zone["lon"]}.</p><p>Natural Resources Canada's fourth-edition plant hardiness map uses the 1991–2020 climate period. This is one point within the community and a different address may fall in another zone. Coordinates are from GeoNames. Source data retrieved {escape(metadata["retrieved"])}.</p><p><a href="../../?{escape(query, quote=True)}">Check this point or enter another location</a> · <a href="https://atlas.gc.ca/PlantHardiness/plantHardinessZones.html">NRCan map and method</a></p>'''
        destination = directory / slug
        destination.mkdir()
        url = f'https://coolcode.ca/{tool["id"]}/places/{slug}/'
        (destination / "index.html").write_text(page(title, url, content), encoding="utf-8")
        entries.append((slug, title, url))
    targets = [("Acer rubrum Linnaeus var. rubrum", "red-maple-native-status", "Red maple native status in Canada"), ("Picea mariana", "black-spruce-native-status", "Black spruce native status in Canada")]
    for scientific, slug, title in targets:
        plant = next((p for p in plants if p["name"].startswith(scientific) and p["distribution"]), None)
        if not plant:
            continue
        statuses = []
        for row in plant["distribution"]:
            values = " · ".join(filter(None, [row["occurrence"], row["establishment"], row["remarks"]]))
            statuses.append(f'<li>{escape(row["province"])} — {escape(values)}</li>')
        statuses = "".join(statuses)
        query = urlencode({"plant": scientific})
        content = f'''<p><strong>{escape(plant["name"])}</strong></p><p>VASCAN records the following provincial and territorial statements for this taxon. An omitted jurisdiction has no statement for this taxon in the downloaded file.</p><ul>{statuses}</ul><p>Canadensys VASCAN, CC0. Retrieved {escape(metadata["retrieved"])}.</p><p><a href="../../?{escape(query, quote=True)}">Search this plant and other names</a> · <a href="https://data.canadensys.net/vascan/taxon/{escape(plant["id"], quote=True)}">Original VASCAN record and citations</a></p>'''
        destination = directory / slug
        destination.mkdir()
        url = f'https://coolcode.ca/{tool["id"]}/places/{slug}/'
        (destination / "index.html").write_text(page(title, url, content), encoding="utf-8")
        entries.append((slug, title, url))
    entries.extend(write_federal_examples(data, directory, plants, tool))
    links = "".join(f'<li><a href="./{slug}/">{escape(title)}</a></li>' for slug, title, _ in entries)
    (directory / "index.html").write_text(f'''<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Canadian plant and zone examples · Plant Atlas</title><link rel="canonical" href="https://coolcode.ca/{tool["id"]}/places/"><link rel="stylesheet" href="../style.css"><script defer src="/assets/tool-finder.js" referrerpolicy="no-referrer"></script></head><body><header><a href="https://coolcode.ca/">CoolCode.ca</a><a href="../">Plant Atlas</a></header><main><h1>Canadian plant and zone examples</h1><p>Explore saved NRCan community points and VASCAN plant records.</p><ul>{links}</ul></main></body></html>''', encoding="utf-8")
    sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for url in [f'https://coolcode.ca/{tool["id"]}/', f'https://coolcode.ca/{tool["id"]}/places/'] + [entry[2] for entry in entries]:
        ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = url
    ET.ElementTree(sitemap).write(stage / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    return '<section class="sample-pages"><h2>Explore saved examples</h2><p>Canadian planting zones and plant status from real records.</p><a href="./places/">Browse all examples</a></section>'
