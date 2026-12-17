// Municipal place IDs and jurisdictions. Province-level seasonal records
// cannot establish a bloom date at any individual street or park.
const cities={BC:'vancouver',NS:'halifax',AB:'edmonton',QC:'montreal'};
const events={bloom:'First bloom',leaf:'Leafing out',mid:'Mid bloom'};
const scientific = s=>typeof s==='string' && /^[A-Z][a-z]+ [a-z][a-z-]+$/.test(s);
const date = s=>typeof s==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s));

export function matchTaxon(params,names,plants,provinces) {
  if (!params.has('taxon') && !params.has('species')) return null;
  const taxon=params.get('taxon'),species=params.get('species'),province=params.get('province');
  if (!['taxon','species','province'].every(k=>params.getAll(k).length===1) ||
      !/^\d+$/.test(taxon) || !scientific(species) || !provinces.includes(province) ||
      !Object.hasOwn(names,taxon) || names[taxon]!==species ||
      Object.values(names).filter(n=>n===species).length!==1) return {invalid:true};
  const matches=plants.filter(r=>r.id===taxon && (r.name===species || r.name.startsWith(species+' ')));
  return matches.length===1 ? {taxon,species,province} : {invalid:true};
}

export function fieldLinks(taxon,species,province,trees,spring) {
  if (!scientific(species) || !/^\d+$/.test(taxon) || !/^[A-Z]{2}$/.test(province)) return [];
  const city=cities[province], record=city && trees?.schema===1 && trees.cities?.[city];
  const count=record?.counts?.[species];
  const links=[];
  if (Number.isSafeInteger(count) && count>0 && Number.isSafeInteger(record.total) && count<=record.total &&
      typeof record.name==='string' && record.name && date(record.checked)) {
    links.push({
      href:'/canopycensus/?'+new URLSearchParams({city,species})+'#search',
      label:record.name+' · '+count.toLocaleString('en-CA')+' tree '+(count===1?'record':'records'),
      note:'Municipal inventory · Checked '+record.checked
    });
  }
  const plant=spring?.schema===1 && spring.taxa?.[taxon];
  if (plant?.species!==species || typeof plant.name!=='string' || !plant.name.trim() || !date(spring.edition)) return links;
  for (const [kind,label] of Object.entries(events)) {
    const year=plant.events?.[kind]?.[province];
    if (!Number.isInteger(year) || year<1800 || year>Number(spring.edition.slice(0,4))) continue;
    links.push({
      href:'/springclock/#'+new URLSearchParams({kind,name:plant.name,a:province,b:'solo',year,taxon,species}),
      label:label+' · '+year,
      note:'Spring Clock · Latest qualifying year'
    });
  }
  return links;
}

// VASCAN may report floristic status only below species rank.
export function belowSpecies(plants,names,species,province) {
  if (!scientific(species)) return [];
  return plants.filter(p=>
    (names[p.id]?.startsWith(species+' var. ') || names[p.id]?.startsWith(species+' subsp. ')) &&
    p.distribution.some(row=>row.province===province));
}
