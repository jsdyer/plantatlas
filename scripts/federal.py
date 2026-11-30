"""Save exact population matches used by the permanent federal plant examples."""
import json
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://coolcode.ca/saraatlas/data/'


def read_source(name, local=None):
    if local is not None:
        return json.loads((local / name).read_text())
    with urlopen(Request(BASE + name, headers={'User-Agent':'CoolCode.ca Plant Atlas'}), timeout=60) as response:
        return json.load(response)


def saved_listings(config, names, local=None):
    index = read_source('index.json', local)
    wanted = set()
    for example in config:
        scientific = example['scientific']
        if list(names.values()).count(scientific) != 1:
            raise ValueError(f'Expected one accepted VASCAN taxon for {scientific}')
        wanted.add(scientific)
    result = {'period': index['period'], 'source_checked_at': index['checked_at'], 'species': {}}
    for group in index['groups']:
        filename = group['file']
        if Path(filename).name != filename or not filename.endswith('.json'):
            raise ValueError('Invalid SARA Atlas data filename')
        rows = read_source(filename, local)
        if len(rows) != group['count']:
            raise ValueError('Partial federal listing group')
        for row in rows:
            if row[2] in ['Plants','Mosses','Lichens'] and row[3] in wanted:
                result['species'].setdefault(row[3], []).append(row)
    # An explicitly empty list represents a disappeared match after a genuine complete refresh.
    if len(index['groups']) != 4 or sum(g['count'] for g in index['groups']) != index['count']:
        raise ValueError('Incomplete federal listing index')
    for scientific in wanted:
        result['species'].setdefault(scientific, [])
    return result
