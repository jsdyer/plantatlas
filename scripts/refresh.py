#!/usr/bin/env python3
"""Refresh Canadian place names, VASCAN plants and documented zone examples."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import csv
from datetime import date, datetime, timezone
import io
import json
from pathlib import Path
import re
import tempfile
from urllib.parse import urlencode
import urllib.request
import zipfile
from xml.etree import ElementTree
from federal import saved_listings

ROOT = Path(__file__).resolve().parents[1]
PLACES_URL = "https://download.geonames.org/export/dump/CA.zip"
PLANTS_URL = "https://data.canadensys.net/ipt/archive.do?r=vascan"
ZONE_URL = "https://maps-cartes.services.geo.ca/server_serveur/rest/services/NRCan/PlantHardiness_en/MapServer/0/query"
ADMIN = {"01": "AB", "02": "BC", "03": "MB", "04": "NB", "05": "NL", "07": "NS", "08": "ON", "09": "PE", "10": "QC", "11": "SK", "12": "YT", "13": "NT", "14": "NU"}
EXAMPLES = [("Halifax", "NS"), ("Vancouver", "BC"), ("Langley", "BC"), ("Toronto", "ON"), ("Ottawa", "ON"), ("Montréal", "QC"), ("Québec", "QC"), ("Winnipeg", "MB"), ("Calgary", "AB"), ("Edmonton", "AB"), ("Saskatoon", "SK"), ("Regina", "SK"), ("Charlottetown", "PE"), ("St. John's", "NL"), ("Yellowknife", "NT"), ("Whitehorse", "YT"), ("Iqaluit", "NU"), ("Fredericton", "NB"), ("Victoria", "BC")]


def download(url, file_path=None):
    if file_path:
        return Path(file_path).read_bytes()
    request = urllib.request.Request(url, headers={"User-Agent": "CoolCode.ca plant data"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def read_places(raw):
    places = []
    with zipfile.ZipFile(io.BytesIO(raw)) as archive, archive.open("CA.txt") as source:
        for row in csv.reader(io.TextIOWrapper(source, encoding="utf-8"), delimiter="\t"):
            if len(row) < 15 or row[6] != "P" or row[10] not in ADMIN:
                continue
            try:
                place = {"n": row[1], "p": ADMIN[row[10]], "lat": float(row[4]), "lon": float(row[5]), "population": int(row[14] or 0)}
            except ValueError:
                continue
            places.append(place)
    if len(places) < 10000:
        raise ValueError("Place-name file is unexpectedly small")
    return places


def accepted_canonical(row):
    genus = row['genus'].strip()
    species = row['specificEpithet'].strip()
    if not genus or not species or '×' in row['scientificName']:
        return None
    rank = row['taxonRank'].casefold()
    epithet = row['infraspecificEpithet'].strip()
    if rank == 'species' and not epithet:
        return f'{genus} {species}'
    marker = {'subspecies':'subsp.', 'variety':'var.'}.get(rank)
    if marker and epithet:
        return f'{genus} {species} {marker} {epithet}'
    return None


def canonical_names(raw, plants):
    """Require matching accepted ID and full source name and a single accepted taxon per canonical."""
    imported = {p['id']: p['name'] for p in plants}
    by_name = defaultdict(list)
    with zipfile.ZipFile(io.BytesIO(raw)) as archive, archive.open('taxon.txt') as source:
        for row in csv.DictReader(io.TextIOWrapper(source, encoding='utf-8-sig'), delimiter='\t'):
            if row['taxonomicStatus'].lower() != 'accepted':
                continue
            name = accepted_canonical(row)
            if name:
                by_name[name].append((row['id'], row['scientificName']))
    return {matches[0][0]: name for name, matches in by_name.items()
            if len(matches) == 1 and imported.get(matches[0][0]) == matches[0][1]}


def plant_edition(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        metadata = ElementTree.fromstring(archive.read("eml.xml"))
    published = metadata.findtext("{*}dataset/{*}pubDate", "").strip()
    return date.fromisoformat(published).isoformat()


def jurisdiction(row):
    """Keep the two VASCAN floristic areas separate inside the NL selection."""
    if row["countryCode"] != "CA":
        return None
    if not row["locationID"] and row["locality"] in ("Newfoundland", "Labrador"):
        return {"province": "NL", "area": row["locality"]}
    code = row["locationID"].removeprefix("ISO3166-2:CA-")
    if code not in ADMIN.values():
        raise ValueError("Unknown Canadian VASCAN jurisdiction")
    return {"province": code}


def read_plants(raw):
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        def table(name):
            return csv.DictReader(io.TextIOWrapper(archive.open(name), encoding="utf-8-sig"), delimiter="\t")
        taxa = {}
        accepted = {}
        for row in table("taxon.txt"):
            accepted[row["id"]] = row["acceptedNameUsageID"] or row["id"]
            if row["taxonomicStatus"].lower() == "accepted" and row["taxonRank"].lower() in {"species", "subspecies", "variety"}:
                taxa[row["id"]] = {"id": row["id"], "name": row["scientificName"], "common": [], "synonyms": [], "distribution": []}
        for row in table("taxon.txt"):
            target = taxa.get(accepted.get(row["id"]))
            if target is not None and row["id"] != accepted[row["id"]] and row["scientificName"]:
                target["synonyms"].append(row["scientificName"])
        for row in table("vernacularname.txt"):
            target = taxa.get(accepted.get(row["id"], row["id"]))
            if target is not None and row["vernacularName"] and row["vernacularName"] not in target["common"]:
                target["common"].append(row["vernacularName"])
        for row in table("distribution.txt"):
            target = taxa.get(row["id"])
            location = jurisdiction(row)
            if target is not None and location:
                target["distribution"].append({**location, "occurrence": row["occurrenceStatus"], "establishment": row["establishmentMeans"], "source": row["source"], "remarks": row["occurrenceRemarks"]})
    areas = {d.get("area", d["province"]) for t in taxa.values() for d in t["distribution"]}
    if areas != (set(ADMIN.values()) - {"NL"}) | {"Labrador", "Newfoundland"}:
        raise ValueError("VASCAN jurisdiction coverage changed. Check source codes and localities.")
    if len(taxa) < 7000:
        raise ValueError("VASCAN archive is unexpectedly small")
    return sorted(taxa.values(), key=lambda row: row["name"])


def zone_for(place):
    params = {"geometry": f'{place["lon"]},{place["lat"]}', "geometryType": "esriGeometryPoint", "inSR": "4326", "spatialRel": "esriSpatialRelIntersects", "outFields": "zone", "returnGeometry": "false", "f": "json"}
    try:
        data = json.loads(download(ZONE_URL + "?" + urlencode(params)))
        features = data.get("features", [])
        if features:
            zone = features[0]["attributes"]["zone"]
            if isinstance(zone, str) and re.fullmatch(r"[0-9]{1,2}[ab]", zone):
                return {**place, "zone": zone}
    except (OSError, KeyError, ValueError):
        return None
    return None


def atomic_json(path, value):
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=path.parent, delete=False) as handle:
        json.dump(value, handle, ensure_ascii=False, separators=(",", ":"))
        temporary = Path(handle.name)
    temporary.replace(path)


def refresh(place_file=None, plant_file=None):
    places = read_places(download(PLACES_URL, place_file))
    plant_source = download(PLANTS_URL, plant_file)
    plants = read_plants(plant_source)
    edition = plant_edition(plant_source)
    names = canonical_names(plant_source, plants)
    federal = saved_listings(json.loads((ROOT / "web/federal-examples.json").read_text()), names)
    selected = []
    for name, province in EXAMPLES:
        matches = [p for p in places if p["n"].casefold() == name.casefold() and p["p"] == province]
        if not matches:
            raise ValueError(f"GeoNames example missing: {name}, {province}. Previous data was kept.")
        selected.append(max(matches, key=lambda p: p["population"]))
    with ThreadPoolExecutor(max_workers=8) as pool:
        outcomes = list(pool.map(zone_for, selected))
    missing = [f'{place["n"]}, {place["p"]}' for place, zone in zip(selected, outcomes) if zone is None]
    if missing:
        raise ValueError(f"NRCan zone examples unavailable: {'; '.join(missing)}. Previous data was kept.")
    retrieved = datetime.now(timezone.utc).date().isoformat()
    metadata = {
        "retrieved": retrieved,
        "place_count": len(places),
        "plant_count": len(plants),
        "vascan_edition": edition,
        "zone_edition": "Canadian plant hardiness, 1991–2020",
    }
    if place_file is None and plant_file is None:
        metadata["checked_at"] = retrieved
    dest = ROOT / "web/data"
    dest.mkdir(parents=True, exist_ok=True)
    atomic_json(dest / "places.json", places)
    atomic_json(dest / "plants.json", plants)
    atomic_json(dest / "canonical-names.json", names)
    atomic_json(dest / "federal-listings.json", federal)
    atomic_json(dest / "zones.json", outcomes)
    atomic_json(dest / "metadata.json", metadata)
    print(f'Saved {len(places):,} places, {len(plants):,} accepted taxa and {len(outcomes)} zone examples')


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--places", help="Use a downloaded GeoNames CA.zip")
    parser.add_argument("--vascan", help="Use a downloaded VASCAN archive")
    args = parser.parse_args()
    refresh(args.places, args.vascan)
