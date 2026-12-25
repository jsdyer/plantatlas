import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {catalogue,selected,linked,summarize} from '../web/thaw-model.mjs';
const {pairs,total}=catalogue(JSON.parse(readFileSync('web/seasons-2006-2025.json')));
const params=new URLSearchParams();
test('ECCC Victoria match with both minimum-temperature flags and leap day retained',()=>{
  assert.equal(total,99);
  assert.equal(pairs.length,27);
  const {match:{a,b,gap},day}=selected(pairs,params);
  assert.deepEqual([a.id,b.id,a.cold,b.cold],['1018611.2014','1018611.2016',14,14]);
  assert.deepEqual([a.start,a.stop,a.longest,a.estimates],['0225','1128',277,2]);
  assert.deepEqual([b.start,b.stop,b.longest,b.estimates],['0104','1205',337,3]);
  assert.equal(gap,60);
  assert.deepEqual([day,a.days.get(day).low,b.days.get(day).low],['0224',-0.2,6.4]);
  assert.equal(a.days.has('0229'),false);assert.equal(b.days.has('0229'),true);
});
test('all menu pairs and both views share exact dates',()=>{
  for(const match of pairs){
    assert.equal(match.a.cold,match.b.cold);
    for(const mode of ['count','span']){
      const url=new URL(linked({match,mode,day:'1225'}),'https://coolcode.ca/plantatlas/');
      const choice=selected(pairs,url.searchParams);
      assert.equal(choice.match,match);assert.equal(choice.mode,mode);assert.equal(choice.day,'1225');
      assert.equal(choice.missing,false);
    }
  }
  const bad=selected(pairs,new URLSearchParams('thaw=x&show=broken&day=0231'));
  assert.ok(bad.missing);assert.equal(bad.mode,'span');assert.equal(bad.day,'0224');
  assert.equal(selected([],params),null);
});
test('threshold includes zero, a missing day excludes a year, ties keep earliest',()=>{
  const station={code:'TEST',estimated:[1],minimum:[1,1,0,2,3,...Array(360).fill(-1)]};
  const row=summarize(station,2007,2007);
  assert.deepEqual([row.longest,row.cold,row.start,row.stop],[2,361,'0101','0102']);
  assert.equal(row.days.get('0102').estimate,true);
  station.minimum[166]=null;
  assert.equal(summarize(station,2007,2007),null);
  assert.equal(summarize(station,2008,2007),null);
});
test('new stations work with no presets and equal stretches',()=>{
  const stations=['Z999999','Z888888'].map(code=>({code,estimated:[],minimum:Array(366).fill(3)}));
  const d=catalogue({first:2024,last:2024,stations});
  const {match}=selected(d.pairs,params);
  assert.equal(match.id,'Z888888.2024-Z999999.2024');
  assert.equal(match.gap,0);assert.equal(match.a.longest,366);
});
