import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesPlant, validCoordinates } from '../web/model.mjs';
test('searches common names and scientific synonyms without accent sensitivity', () => { const plant = { name: 'Acer rubrum', common: ['érable rouge'], synonyms: ['Red maple'] }; assert.equal(matchesPlant(plant, 'erable rouge'), true); assert.equal(matchesPlant(plant, 'red maple'), true); assert.equal(matchesPlant(plant, 'birch'), false); });
test('checks coordinate bounds and rejects non-numbers', () => { assert.equal(validCoordinates(44.6488, -63.5752), true); assert.equal(validCoordinates(91, 0), false); assert.equal(validCoordinates(NaN, 0), false); });

import { federalMatches } from '../web/model.mjs';
test('exact federal names preserve ranks, populations and source-specific assessment fields', () => {
  const rows = [
    ['Example','Endangered','Plants','Genus example','Western population','Threatened','2020-04-03'],
    ['Example','Threatened','Plants','Genus example','Eastern population','',''],
    ['Variety','Endangered','Plants','Genus example var. minor','Whole listed entry','',''],
    ['Animal','Special Concern','Birds','Genus example','Whole listed entry','','']
  ];
  assert.deepEqual(federalMatches(rows,' Genus   example '),rows.slice(0,2));
  assert.deepEqual(federalMatches(rows,'Genus example var. minor'),[rows[2]]);
  assert.deepEqual(federalMatches(rows,''),[]);
});
