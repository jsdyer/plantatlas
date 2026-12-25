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
                page.click('#thaw-invite')
                assert 'A tie at 14 days' in page.inner_text('#thaw-result')
                page.locator('#thaw-span').press('Enter')
                assert '60 days longer' in page.inner_text('#thaw-result')
                assert page.locator('#thaw-a-grid .ice').count() == page.locator('#thaw-b-grid .ice').count() == 14
                assert page.locator('#thaw-a-grid .run').count() == 277
                assert page.locator('#thaw-b-grid .run').count() == 337
                assert '−0.2' in page.inner_text('#thaw-a-low').replace('-', '−')
                assert '6.4' in page.inner_text('#thaw-b-low')
                page.locator('#thaw-b-grid [data-date="0229"]').click()
                assert 'No Feb 29' in page.inner_text('#thaw-a-low')
                assert 'day=0229' in page.get_attribute('#thaw-link','href')
                page.locator('#thaw-date').press('ArrowRight')
                assert 'day=0301' in page.get_attribute('#thaw-link','href')
                page.locator('#thaw-presets button').filter(has_text='Winnipeg').click()
                assert '16 days longer' in page.inner_text('#thaw-result')
                assert '176 days' in page.inner_text('#thaw-story')
                root=f'http://127.0.0.1:{server.server_port}/example-tool/'
                for width in (320,1120):
                    page.set_viewport_size({'width':width,'height':850})
                    page.goto(root+'?thaw=1018611.2014-1018611.2016#thaw')
                    page.wait_for_selector('#thaw-result:not(:empty)')
                    assert '60 days longer' in page.inner_text('#thaw-result')
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    assert page.locator('#thaw-choice option').count() == 27
                    page.locator('#thaw details summary').click()
                    assert 'CLIMATE_IDENTIFIER=1018611' in page.get_attribute('#thaw-a-source','href')
                    assert 'flagged 3' in page.text_content('#thaw-b-info'), page.text_content('#thaw-b-info')
                page.set_viewport_size({'width':390,'height':844})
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
                page.wait_for_selector('#seed-results')
                assert page.locator('#seed .cc-lens-open').is_visible()
                assert page.locator('#seed-left option').count()>=20
                page.select_option('#seed-left','1106178')
                assert 'PITT MEADOWS' in page.inner_text('#left-season')
                page.locator('#seed-reset').click()
                assert '4 of 4 fit' in page.inner_text('#left-season')
                assert '4 of 6 fit' in page.inner_text('#right-season')
                page.locator('#packet-review summary').click()
                page.locator('#packet').fill('65–88 days to maturity')
                assert page.locator('#packet-use').is_disabled()
                page.select_option('#packet-basis','sow')
                page.locator('#packet-use').click()
                assert page.input_value('#seed-b')=='88' and page.input_value('#seed-basis')=='sow'
                page.locator('#seed-back').click()
                assert page.input_value('#seed-month')=='7' and page.input_value('#seed-day')=='25'
                page.select_option('#seed-month','2')
                page.select_option('#seed-day','29')
                page.locator('#seed-toggle').click()
                assert 'No such date' in page.inner_text('#seed-years')
                assert page.locator('#seed-years tbody tr').count()==40
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.locator('#seed-a').fill('0')
                assert page.locator('#seed-results').is_hidden()
                page.locator('#seed-reset').click()
                assert 'missing day' in page.inner_text('#seed-years')
                page.locator('#seed-toggle').click()
                page.set_viewport_size({'width':1280,'height':900})
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
                page.evaluate('window.print = () => {}')
                import re
                for size in ['Letter','A4']:
                    page.locator('#seed-print').click()
                    assert page.locator('body').get_attribute('class')=='print-planner'
                    pdf=page.pdf(format=size,margin={side:'0.5in' for side in ['top','bottom','left','right']})
                    assert len(re.findall(rb'/Type /Page\b',pdf))==1
                assert not errors, errors
                browser.close()
        finally:
            server.shutdown()
    print('Browser checks passed: default result, safe search and mobile layout')

if __name__ == '__main__':
    main()
