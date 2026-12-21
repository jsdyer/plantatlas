"""Prepare an independent fixed edition of ECCC local daily temperature minima."""
import argparse
import datetime as dt
import hashlib
import json
import math
from pathlib import Path
import re
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
DAY = dt.timedelta(days=1)


def source(code, first, last):
    if not re.fullmatch(r"[A-Z0-9]{7}", code) or not 1 <= last - first < 27:
        raise ValueError("Use a climate identifier and a 2–27 year window")
    return (f"https://api.weather.gc.ca/collections/climate-daily/items?CLIMATE_IDENTIFIER={code}"
            f"&datetime={first}-01-01/{last}-12-31&properties=CLIMATE_IDENTIFIER,STATION_NAME,"
            "LOCAL_DATE,MIN_TEMPERATURE,MIN_TEMPERATURE_FLAG&limit=10000&f=json")


def extract(raw, code, label, first, last):
    doc = json.loads(raw)
    features = doc["features"]
    if len(features) != doc["numberMatched"] or len(features) != doc["numberReturned"] or not features:
        raise ValueError("Incomplete response for " + code)
    start = dt.date(first, 1, 1)
    length = (dt.date(last + 1, 1, 1) - start).days
    values, estimated, seen = [None] * length, [], set()
    name = features[0]["properties"]["STATION_NAME"]
    for f in features:
        p = f["properties"]
        day = (dt.date.fromisoformat(p["LOCAL_DATE"][:10]) - start).days
        if (p["CLIMATE_IDENTIFIER"] != code or p["STATION_NAME"] != name or
                day < 0 or day >= length or day in seen):
            raise ValueError("Inconsistent station or date for " + code)
        seen.add(day)
        val, flag = p["MIN_TEMPERATURE"], p["MIN_TEMPERATURE_FLAG"]
        if val is None:
            continue
        if flag not in [None, "E"] or not math.isfinite(val) or not -75 <= val <= 50:
            raise ValueError("Check minimum or flag for " + code)
        if flag == "E":
            estimated.append(day)
        values[day] = val
    if sum(v is not None for v in values) < length * .5:
        raise ValueError("Too few minima for " + code)
    return {"code": code, "name": name, "label": label, "collected": doc["timeStamp"],
            "source": source(code, first, last), "sha256": hashlib.sha256(raw).hexdigest(),
            "estimated": sorted(estimated), "minimum": values}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Directory of original ECCC JSON files <climate id>.json")
    args = parser.parse_args()
    config = json.loads((ROOT/"scripts/seasons.json").read_text())
    first, last = config["first"], config["last"]
    records = []
    if len(set(config["example"])) != 2 or not set(config["example"]) <= set(config["stations"]):
        raise ValueError("Choose two available example stations")
    for code, label in config["stations"].items():
        if args.cache:
            raw = (args.cache / (code + ".json")).read_bytes()
        else:
            with urlopen(source(code, first, last), timeout=90) as response:
                raw = response.read()
        records.append(extract(raw, code, label, first, last))
    config["stations"] = records
    out = ROOT/"web"/f"seasons-{first}-{last}.json"
    tmp = out.with_suffix(".tmp")
    tmp.write_text(json.dumps(config, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    tmp.replace(out)
    print(f"Built {len(records)} station histories")


if __name__ == "__main__":
    main()
