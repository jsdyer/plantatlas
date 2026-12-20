"""Check the built explorer at a project subpath and phone width."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def main():
    with tempfile.TemporaryDirectory() as temporary:
        shutil.copytree(ROOT / 'dist', Path(temporary) / 'example-tool')
        server = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=temporary))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
                page = browser.new_page(viewport={'width': 390, 'height': 844})
                errors = []
                page.on('pageerror', lambda error: errors.append(str(error)))
                assessment = ['Butternut', 'Endangered', 'Plants', 'Juglans cinerea', 'Whole listed entry',
                              'E - Endangered (E)', '2017-04-28', 'Plants']
                def federal_data(route):
                    if route.request.url.endswith('/index.json'):
                        route.fulfill(json={'groups': [{'file': 'plants.json'}], 'period': 'Test consolidation'})
                    else:
                        route.fulfill(json=[assessment])
                page.route('https://coolcode.ca/saraatlas/data/**', federal_data)
                page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/')
                page.wait_for_selector('#plants .record', timeout=30000)
                assert 'matching taxa' in page.locator('#plant-status').inner_text()
                assert page.locator('#place').bounding_box()['y'] < 844
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.get_by_role('link',name='Try Butternut in Ontario').click()
                page.get_by_text('Schedule 1 legal status: Endangered', exact=False).first.wait_for()
                assert '2017-04-28' in page.locator('#plants').inner_text()
                assert 'Test consolidation' in page.locator('#plants').inner_text()
                page.locator('#plant-query').fill('<img src=x onerror=alert(1)>')
                page.wait_for_timeout(350)
                assert page.locator('img').count() == 0
                assert '0 matching taxa' in page.locator('#plant-status').inner_text()
                page.route('**/canopycensus/data/tree-species.json',lambda r:r.fulfill(json={
                    'schema':1,'cities':{'halifax':{'total':10,'name':'Halifax','checked':'2026-01-01',
                    'counts':{'Acer rubrum':7}}}}))
                page.goto(f'http://127.0.0.1:{server.server_port}/example-tool/?taxon=9212&species=Acer+rubrum&province=NS#native')
                a=page.locator('.field-links a').first
                assert a.get_attribute('href')=='/canopycensus/?city=halifax&species=Acer+rubrum#search'
                assert 'Acer rubrum var. rubrum' in page.locator('#plants').inner_text()
                page.locator('#province').select_option('NL')
                assert 'Newfoundland ·' in page.locator('#plants').inner_text()
                assert not page.locator('.field-links a').count()
                page.locator('#plant-query').fill('maple')
                page.locator('#later').click()
                assert 'Showing 21' in page.locator('#plant-status').inner_text()
                page.locator('#earlier').click()
                assert 'Showing 1–20' in page.locator('#plant-status').inner_text()
                page.route('**/PlantHardiness_en/**',lambda r:r.fulfill(json={'features':[]}))
                page.locator('#place').fill('Vancouver')
                assert not page.locator('#latitude').input_value()
                page.locator('#place-options button').first.click()
                page.locator('#use-province').click()
                assert page.locator('#province').input_value()=='BC'
                page.locator('#longitude').fill('-123')
                assert not page.locator('#place').input_value()
                assert not page.locator('#use-province').is_visible()
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()
    print('Browser checks passed: default result, safe search and mobile layout')

if __name__ == '__main__':
    main()
