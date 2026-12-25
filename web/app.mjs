import {readSnapshot} from './compact.mjs';
import {fieldLinks,matchTaxon,belowSpecies} from './field.mjs';
let requested=null, canonical={}, indexes;
const namesFile = new URL('./data/canonical-names.json',import.meta.url);
let scientificNames;
function loadNames() {
  return scientificNames ||= readJson(namesFile);
}
function publicIndexes() {
  // Both files are shared by all visitors. No name, search string or coordinates go to either tool.
  const load=async path=>{
    try {
      const response=await fetch(path,{credentials:'omit',referrerPolicy:'no-referrer'});
      return response.ok ? await response.json() : null;
    } catch {return null;}
  };
  return indexes ||= Promise.all([load('/canopycensus/data/tree-species.json'),load('/springclock/data/plant-links.json')]);
}
async function fieldNotes(article,plant,province,region) {
  const name=canonical[plant.id];
  if (!name || !(plant.name===name || plant.name.startsWith(name+' '))) return;
  const [trees,spring]=await publicIndexes();
  if (!article.isConnected) return;
  const links=fieldLinks(plant.id,name,province,trees,spring);
  if (!links.length) return;
  const panel=node('aside','','field-links');
  panel.append(node('h4','More records for '+name+' in '+region));
  for (const dest of links) {
    const a=node('a',dest.label+' →');
    a.href=dest.href;
    a.referrerPolicy='no-referrer';
    panel.append(a,node('small',dest.note));
  }
  panel.append(node('p','Tree inventories include planted specimens. Seasonal reports cover the province and can come from different sites each year.'));
  article.append(panel);
}
import { normalise, matchesPlant, validCoordinates, federalMatches } from './model.mjs';
const listingBase = 'https://coolcode.ca/saraatlas/data/';
let listingPromise;
async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Federal listings are unavailable');
  return response.json();
}
async function federalListings() {
  if (!listingPromise) {
    listingPromise = (async () => {
      const [index, names] = await Promise.all([
        readJson(listingBase + 'index.json'),
        loadNames()
      ]);
      const groups = await Promise.all(index.groups.map(group => readJson(listingBase + group.file)));
      return {names, rows: groups.flat(), period: index.period};
    })().catch(error => { listingPromise = null; throw error; });
  }
  return listingPromise;
}
async function showFederalStatus(article, plant) {
  const link = node('a','Explore federal species-at-risk records');
  const updateLink = name => { link.href = 'https://coolcode.ca/saraatlas/?' + new URLSearchParams({q:name}); };
  updateLink(plant.name);
  article.append(document.createTextNode(' · '), link);
  try {
    const {names, rows, period} = await federalListings();
    const scientific = names[plant.id];
    if (!scientific) return;
    updateLink(scientific);
    const matches = federalMatches(rows, scientific);
    if (!matches.length) return;
    const section = node('section');
    section.append(node('h4','Federal species-at-risk records'), node('p',period));
    for (const row of matches) {
      const status = node('p');
      status.append(node('strong',row[0] + ' · ' + row[4]), document.createElement('br'),
                    document.createTextNode('Schedule 1 legal status: ' + row[1]), document.createElement('br'),
                    document.createTextNode(row[5] ? 'COSEWIC assessment: ' + row[5] + (row[6] ? ' · ' + row[6] : '') :
                      'A matching COSEWIC assessment was unavailable for this listing.'));
      section.append(status);
    }
    article.append(section);
  } catch {
    article.append(node('p','Federal records could not load. Open SARA Atlas to search its listings.'));
  }
}
const $ = id => document.getElementById(id);
let places = [], plants = [];
function node(tag, text, className) { const result = document.createElement(tag); if (text) result.textContent = text; if (className) result.className = className; return result; }
// Editing a point invalidates both its old label and any pending map result.
let zoneRequest = 0;
function pendingPoint(manual) {
  zoneRequest++;
  clearTimeout(timer);
  $('use-province').hidden = true;
  $('place-options').replaceChildren();
  if (manual) {
    $('place').value = '';
    $('zone-result').textContent = 'Check the coordinates to see the zone for this point.';
  } else {
    $('latitude').value = $('longitude').value = '';
    $('zone-result').textContent = 'Choose a community below its name or enter coordinates.';
  }
}
function choosePlace(place) {
  $('place').value = place.n + ', ' + place.p;
  $('latitude').value = place.lat;
  $('longitude').value = place.lon;
  $('place-options').replaceChildren();
  const option = Array.from($('province').options).find(o => o.value === place.p);
  const link = $('use-province');
  link.hidden = !option;
  if (option) {
    link.textContent = 'Check native plants in ' + option.textContent + ' →';
    link.onclick = () => {
      $('province').value = option.value;
      $('province').dispatchEvent(new Event('change'));
    };
  }
  checkZone();
}
function showSuggestions() {
  const query = normalise($('place').value).trim();
  $('place-options').replaceChildren();
  if (query.length < 2) return;
  const found = places.filter(p => normalise(`${p.n} ${p.p}`).includes(query)).sort((a, b) => b.population - a.population).slice(0, 10);
  if (!found.length) $('place-options').textContent = 'No matching community. Try a nearby town or enter coordinates.';
  for (const place of found) {
    const button = node('button', `${place.n}, ${place.p}`); button.type = 'button';
    button.addEventListener('click', () => choosePlace(place));
    $('place-options').append(button);
  }
}
async function checkZone() {
  const request = ++zoneRequest;
  if (!$('latitude').value.trim() || !$('longitude').value.trim()) { $('zone-result').textContent = 'Enter a latitude and longitude.'; return; }
  const latitude = Number($('latitude').value), longitude = Number($('longitude').value);
  if (!validCoordinates(latitude, longitude)) { $('zone-result').textContent = 'Enter a valid latitude and longitude.'; return; }
  $('zone-result').textContent = 'Checking the NRCan map…';
  const params = new URLSearchParams({ geometry: `${longitude},${latitude}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: 'zone', returnGeometry: 'false', f: 'json' });
  try {
    const response = await fetch(`https://maps-cartes.services.geo.ca/server_serveur/rest/services/NRCan/PlantHardiness_en/MapServer/0/query?${params}`);
    if (!response.ok) throw new Error('Service unavailable');
    const data = await response.json();
    if (request !== zoneRequest) return;
    if (data.error) throw new Error('Service error');
    const found = [...new Set((data.features || []).map(feature => feature.attributes?.zone).filter(Boolean))];
    $('zone-result').replaceChildren(node('strong', found.length ? `Canadian zone ${found.join(' / ')}` : 'No zone was returned for this point.'), node('p', `Point ${latitude.toFixed(5)}, ${longitude.toFixed(5)} · NRCan 1991–2020 Canadian model.`));
  } catch { if (request === zoneRequest) $('zone-result').textContent = 'The NRCan map service could not be reached. Try again or explore the saved examples below.'; }
}
function addStatus(article,rows) {
  for (const row of rows) {
    article.append(node('p',[row.area,row.occurrence,row.establishment,row.remarks].filter(Boolean).join(' · ')));
    if (!row.source) continue;
    const details=node('details');
    details.append(node('summary','Source for this status'),node('p',row.source));
    article.append(details);
  }
}
let offset = 0;
const pageSize = 20;
function renderPlants(start = 0) {
  offset = start;
  $('pages').hidden = true;
  const query = $('plant-query').value.trim();
  const province = $('province').value;
  $('plants').replaceChildren();
  if (requested?.invalid) {
    $('plant-status').textContent='We couldn’t match this link to one accepted species and region. Enter a plant name to start a new search.';
    return;
  }
  if (query.length < 2) { $('plant-status').textContent = 'Enter at least two characters to search plant names.'; return; }
  const found = plants.filter(plant => requested ? plant.id===requested.taxon : matchesPlant(plant, query));
  const end = Math.min(found.length, offset + pageSize);
  $('pages').hidden = found.length <= pageSize;
  $('earlier').disabled = offset === 0;
  $('later').disabled = end === found.length;
  $('plant-status').textContent = found.length
    ? found.length.toLocaleString('en-CA') + ' matching taxa. Showing ' + (offset + 1) + '–' + end + '.'
    : '0 matching taxa. Try a shorter common or scientific name.';
  const region=$('province').selectedOptions[0]?.textContent;
  if (requested) $('plant-status').textContent='Exact VASCAN species · '+region+'. Edit the plant name to search all taxa.';
  for (const plant of found.slice(offset, end)) {
    const article = node('article', '', 'record');
    article.append(node('h3', plant.name), node('p', plant.common.slice(0, 5).join(' · ') || 'Common name not recorded'));
    const statuses = plant.distribution.filter(row => row.province === province);
    addStatus(article,statuses);
    if (!statuses.length) {
      article.append(node('p','No status recorded for this taxon and jurisdiction in this snapshot.'));
      const children=belowSpecies(plants,canonical,canonical[plant.id],province);
      if (children.length) {
        article.append(node('h4','Varieties or subspecies in '+region),
          node('p','Each status below applies only to the named variety or subspecies. A species name alone can’t identify which one you saw.'));
        for (const child of children) {
          const a=node('a',canonical[child.id]);
          a.href='https://data.canadensys.net/vascan/taxon/'+encodeURIComponent(child.id);
          article.append(a);
          addStatus(article,child.distribution.filter(r=>r.province===province));
        }
      }
    }
    const link = node('a', 'View VASCAN record'); link.href = `https://data.canadensys.net/vascan/taxon/${encodeURIComponent(plant.id)}`; article.append(link);
    showFederalStatus(article, plant); $('plants').append(article);
    fieldNotes(article,plant,province,region);
  }
}
$('earlier').addEventListener('click', () => renderPlants(Math.max(0, offset - pageSize)));
$('later').addEventListener('click', () => renderPlants(offset + pageSize));
for (const id of ['latitude', 'longitude']) {
  $(id).addEventListener('input', () => pendingPoint(true));
  $(id).addEventListener('keydown', e => { if (e.key === 'Enter') checkZone(); });
}
let timer;
$('place').addEventListener('input', () => { pendingPoint(false); timer = setTimeout(showSuggestions, 150); });
$('check-zone').addEventListener('click', checkZone);
let searchTimer;
$('plant-query').addEventListener('input', () => {
  if (requested) {
    requested=null;
    history.replaceState(null,'',location.pathname+'#native');
    $('plants').replaceChildren();
  }
  $('pages').hidden = true;
  clearTimeout(searchTimer);
  searchTimer=setTimeout(renderPlants,180);
});
$('province').addEventListener('change', () => {
  if (requested && !requested.invalid) {
    requested.province=$('province').value;
    history.replaceState(null,'',location.pathname+'?'+new URLSearchParams(requested)+'#native');
  }
  renderPlants();
});
try {
  const load = async file => { const response = await fetch(new URL(`./data/${file}`, import.meta.url)); if (!response.ok) throw new Error(file); return response.json(); };
  const [placeData, plantData, metadata,names] = await Promise.all([
    load('places.json'), readSnapshot('./data/plants.json'), load('metadata.json'), loadNames().catch(()=>({}))]);
  canonical=names;
  places = placeData; plants = plantData;
  const edition = metadata.vascan_edition ? ` · VASCAN edition ${metadata.vascan_edition}` : '';
  $('metadata').textContent = `${metadata.place_count.toLocaleString('en-CA')} place names · ${metadata.plant_count.toLocaleString('en-CA')} accepted plant taxa${edition} · downloaded ${metadata.retrieved}.`;
  const params = new URLSearchParams(location.search);
  if (!zoneRequest && params.has('lat') && params.has('lon')) {
    $('latitude').value = params.get('lat'); $('longitude').value = params.get('lon');
    $('place').value = params.get('place') || 'Selected point';
    $('zone-result').textContent = 'Press Check zone to query this point.';
  }
  if (zoneRequest && !$('latitude').value && !$('longitude').value) showSuggestions();
  const provinces=Array.from($('province').options,x=>x.value);
  requested=matchTaxon(params,canonical,plants,provinces);
  if (requested) $('plant-query').value=requested.species || '';
  else if (params.has('plant')) $('plant-query').value=params.get('plant');
  if (provinces.includes(params.get('province'))) $('province').value=params.get('province');
  renderPlants();
} catch { $('plant-status').textContent = 'The saved plant data could not be loaded. Reload to try again.'; }
