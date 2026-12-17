import json
import sys
import unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT / 'scripts'))
from refresh import jurisdiction, ADMIN


class FloristicAreas(unittest.TestCase):
    def test_blank_codes_are_not_a_general_join_key(self):
        for area in ('Newfoundland','Labrador'):
            row=dict(locationID='',countryCode='CA',locality=area)
            self.assertEqual(jurisdiction(row),{'province':'NL','area':area})
            self.assertIsNone(jurisdiction({**row,'countryCode':'GL'}))
            with self.assertRaises(ValueError):
                jurisdiction({**row,'locality':'Unknown'})

    def test_saved_status_covers_every_region(self):
        plants=json.loads((ROOT/'web/data/plants.json').read_text())
        rows=[r for t in plants for r in t['distribution']]
        self.assertEqual({r['province'] for r in rows},set(ADMIN.values()))
        self.assertEqual({r.get('area') for r in rows if r['province']=='NL'}, {'Newfoundland','Labrador'})
