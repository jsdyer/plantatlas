import test from 'node:test';
import assert from 'node:assert/strict';
import {fieldLinks,matchTaxon,belowSpecies} from '../web/field.mjs';

const name='Acer rubrum', canonical={'1':name,'2':name+' var. rubrum','3':'Acer rubruma var. rubrum'};
const plants=Object.keys(canonical).map(id=>({id,name:canonical[id],distribution:[{province:'NS'}]}));
const params='taxon=1&species=Acer+rubrum&province=NS';
test('Exact name, ID and region must agree, including old and ambiguous URLs',()=>{
  const pick=(p,n=canonical)=>matchTaxon(new URLSearchParams(p),n,plants,['NS']);
  assert.deepEqual(pick(params),{taxon:'1',species:name,province:'NS'});
  assert.equal(pick(params+'&province=NS').invalid,true);
  assert.equal(pick(params,{...canonical,4:name}).invalid,true);
  assert.equal(pick(params.replace('1','2')).invalid,true);
  assert.equal(pick(params.replace('NS','AB')).invalid,true);
  assert.equal(pick('plant=red+maple'),null);
  assert.deepEqual(belowSpecies(plants,canonical,name,'NS'),[plants[1]]);
  assert.deepEqual(belowSpecies(plants,canonical,name,'AB'),[]);
});
test('Only positive, bounded inventory counts and known events become links',()=>{
  const city={name:'Halifax',checked:'2026-12-01',total:9,counts:{[name]:2}};
  const tree={schema:1,cities:{halifax:city}};
  const spring={schema:1,edition:'2026-01-01',taxa:{1:{species:name,name:'Maple, Red',events:{bloom:{NS:2012},leaf:{NS:2100}}}}};
  const links=fieldLinks('1',name,'NS',tree,spring);
  assert.deepEqual(links.map(l=>l.href),['/canopycensus/?city=halifax&species=Acer+rubrum#search',
    '/springclock/#kind=bloom&name=Maple%2C+Red&a=NS&b=solo&year=2012&taxon=1&species=Acer+rubrum']);
  assert.deepEqual(fieldLinks('1',name,'AB',tree,spring),[]);
  city.counts[name]=10;
  assert.deepEqual(fieldLinks('2',name,'NS',tree,spring),[]);
});
