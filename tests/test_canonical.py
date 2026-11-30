import csv
import io
from pathlib import Path
import sys
import unittest
import zipfile
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from refresh import canonical_names

class BotanicalJoinTests(unittest.TestCase):
    def test_accepted_ids_full_authorship_ambiguous_and_infraspecific_names(self):
        rows = [
            ['1','accepted','Genus example (Author)','Genus','example','','species'],
            ['2','accepted','Genus example (Author) var. minor','Genus','example','minor','variety'],
            ['3','accepted','Genus duplicate Author','Genus','duplicate','','species'],
            ['4','accepted','Genus duplicate Other','Genus','duplicate','','species'],
            ['5','accepted','Genus example × Genus other','Genus','example','','species'],
            ['6','accepted','Genus changed Author','Genus','changed','','species'],
        ]
        buf = io.StringIO()
        writer = csv.writer(buf, delimiter='\t')
        writer.writerow(['id','taxonomicStatus','scientificName','genus','specificEpithet','infraspecificEpithet','taxonRank'])
        writer.writerows(rows)
        binary = io.BytesIO()
        with zipfile.ZipFile(binary, 'w') as archive:
            archive.writestr('taxon.txt', buf.getvalue())
        plants = [{'id':r[0], 'name':r[2]} for r in rows]
        plants[-1]['name'] = 'Previous full name'
        self.assertEqual(canonical_names(binary.getvalue(), plants), {'1':'Genus example', '2':'Genus example var. minor'})
