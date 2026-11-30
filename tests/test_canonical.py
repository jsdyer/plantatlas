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

    def test_saved_butternut_contains_separate_status_and_date_in_canonical_html(self):
        import json
        import tempfile
        from results_pages import write_federal_examples
        data = Path(__file__).resolve().parents[1] / 'web/data'
        plants = json.loads((data/'plants.json').read_text())
        federal = json.loads((data/'federal-listings.json').read_text())
        example = json.loads((data.parent/'federal-examples.json').read_text())[0]
        with tempfile.TemporaryDirectory() as tmp:
            entries = write_federal_examples(data, Path(tmp), plants, {'id':'plantatlas'})
            slug,title,url = next(e for e in entries if e[0] == example['slug'])
            page = (Path(tmp)/slug/'index.html').read_text()
            for label in ['COSEWIC assessment', 'Federal Schedule 1 status', federal['period'], url]:
                self.assertIn(label, page)
            for row in federal['species'][example['scientific']]:
                self.assertIn(row[6], page)
