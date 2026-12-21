import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {packet,replay} from '../web/seasons.mjs';

const make = () => ({minimum:Array(731).fill(5),estimated:[59]});
test('a freeze on day zero or either maturity day counts',()=>{
  for(const [index,a,b] of [[0,0,0],[65,0,0],[66,1,0],[85,1,0],[86,1,1]]){
    const station=make();
    station.minimum[index]=0;
    const r=replay(station,2020,2020,1,1,65,85);
    assert.deepEqual([r.a,r.b],[a,b]);
    assert.equal(r.rows[0].estimated,1);
  }
});
test('a missing month in the longer window excludes both counts',()=>{
  const station=make();
  station.minimum.fill(null,31,60);
  const r=replay(station,2020,2020,1,1,20,80);
  assert.equal(r.total,0);
  assert.equal(r.rows[0].missing,'29 missing days');
  assert.throws(()=>replay(station,2020,2020,1,1,0,80));
  assert.throws(()=>replay(station,2020,2020,1,1,80.5,80));
});
test('local dates work across leap days and December boundaries',()=>{
  const station=make();
  assert.equal(replay(station,2020,2021,2,29,5,10).total,1);
  const feb=replay(station,2020,2021,2,28,1,2);
  assert.match(feb.rows[1].aDate,/29/);
  assert.match(feb.rows[0].aDate,/1/);
  const december=replay(station,2020,2021,12,31,2,1);
  assert.equal(december.total,1);
  assert.equal(december.rows[0].missing,'Outside archive');
  assert.match(december.rows[1].aDate,/2/);
});
test('packet ranges are proposals, germination is excluded and ambiguous starts stay blank',()=>{
  assert.deepEqual(packet('Germination 7-14 days. 65–85 days to maturity from transplanting.'),{a:65,b:85,basis:'transplant'});
  assert.deepEqual(packet('Days to maturity: 66. From sowing.'),{a:66,b:null,basis:'sow'});
  assert.deepEqual(packet('Maturité 72 à 90 jours. Semis ou repiquage.'),{a:72,b:90,basis:''});
  assert.equal(packet('Expect germination in 7 days').a,undefined);
  assert.equal(packet('Maturity 80 to 50 days').a,undefined);
});
test('both published station examples retain provenance and gaps',()=>{
  const d=JSON.parse(readFileSync(new URL('../web/seasons-2006-2025.json',import.meta.url)));
  const config=JSON.parse(readFileSync(new URL('../scripts/seasons.json',import.meta.url)));
  assert.deepEqual(d.stations.map(s=>s.code).sort(),Object.keys(config.stations).sort());
  for(const station of d.stations){
    assert.equal(station.minimum.length,7305);
    assert.equal(station.sha256.length,64);
    assert.equal(new URL(station.source).searchParams.get('CLIMATE_IDENTIFIER'),station.code);
    assert.ok(station.estimated.every(i=>Number.isFinite(station.minimum[i])));
  }
  const scores=d.example.map(code=>{
    const r=replay(d.stations.find(s=>s.code===code),d.first,d.last,8,1,65,85);
    return [r.total,r.a,r.b];
  });
  assert.deepEqual(scores,[[4,4,3],[6,6,4]]);
});
