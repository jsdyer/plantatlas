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
        readJson(new URL('./data/canonical-names.json', import.meta.url))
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
function showSuggestions() {
  const query = normalise($('place').value).trim();
  $('place-options').replaceChildren();
  if (query.length < 2) return;
  const found = places.filter(p => normalise(`${p.n} ${p.p}`).includes(query)).sort((a, b) => b.population - a.population).slice(0, 10);
  for (const place of found) {
    const button = node('button', `${place.n}, ${place.p}`); button.type = 'button';
    button.addEventListener('click', () => { $('place').value = `${place.n}, ${place.p}`; $('latitude').value = place.lat; $('longitude').value = place.lon; $('place-options').replaceChildren(); checkZone(); });
    $('place-options').append(button);
  }
}
async function checkZone() {
  if (!$('latitude').value.trim() || !$('longitude').value.trim()) { $('zone-result').textContent = 'Enter a latitude and longitude.'; return; }
  const latitude = Number($('latitude').value), longitude = Number($('longitude').value);
  if (!validCoordinates(latitude, longitude)) { $('zone-result').textContent = 'Enter a valid latitude and longitude.'; return; }
  $('zone-result').textContent = 'Checking the NRCan map…';
  const params = new URLSearchParams({ geometry: `${longitude},${latitude}`, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: 'zone', returnGeometry: 'false', f: 'json' });
  try {
    const response = await fetch(`https://maps-cartes.services.geo.ca/server_serveur/rest/services/NRCan/PlantHardiness_en/MapServer/0/query?${params}`);
    if (!response.ok) throw new Error('Service unavailable');
    const data = await response.json();
    if (data.error) throw new Error('Service error');
    const found = [...new Set((data.features || []).map(feature => feature.attributes?.zone).filter(Boolean))];
    $('zone-result').replaceChildren(node('strong', found.length ? `Canadian zone ${found.join(' / ')}` : 'No zone was returned for this point.'), node('p', `Point ${latitude.toFixed(5)}, ${longitude.toFixed(5)} · NRCan 1991–2020 Canadian model.`));
  } catch { $('zone-result').textContent = 'The NRCan map service could not be reached. Try again or explore the saved examples below.'; }
}
function renderPlants() {
  const query = $('plant-query').value.trim();
  const province = $('province').value;
  $('plants').replaceChildren();
  if (query.length < 2) { $('plant-status').textContent = 'Enter at least two characters to search plant names.'; return; }
  const found = plants.filter(plant => matchesPlant(plant, query));
  $('plant-status').textContent = `${found.length.toLocaleString('en-CA')} matching taxa. Showing up to 20.`;
  for (const plant of found.slice(0, 20)) {
    const article = node('article', '', 'record');
    article.append(node('h3', plant.name), node('p', plant.common.slice(0, 5).join(' · ') || 'Common name not recorded'));
    const statuses = plant.distribution.filter(row => row.province === province);
    article.append(node('p', statuses.length ? statuses.map(row => [row.occurrence, row.establishment, row.remarks].filter(Boolean).join(' · ')).join('; ') : 'No status recorded for this taxon and jurisdiction in this snapshot.'));
    for (const status of statuses) if (status.source) { const details = document.createElement('details'); details.append(node('summary', 'Source for this status'), node('p', status.source)); article.append(details); }
    const link = node('a', 'View VASCAN record'); link.href = `https://data.canadensys.net/vascan/taxon/${encodeURIComponent(plant.id)}`; article.append(link);
    showFederalStatus(article, plant); $('plants').append(article);
  }
}
let timer;
$('place').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(showSuggestions, 150); });
$('check-zone').addEventListener('click', checkZone);
$('plant-query').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(renderPlants, 180); });
$('province').addEventListener('change', renderPlants);
try {
  const load = async file => { const response = await fetch(new URL(`./data/${file}`, import.meta.url)); if (!response.ok) throw new Error(file); return response.json(); };
  const [placeData, plantData, metadata] = await Promise.all([load('places.json'), load('plants.json'), load('metadata.json')]);
  places = placeData; plants = plantData;
  const edition = metadata.vascan_edition ? ` · VASCAN edition ${metadata.vascan_edition}` : '';
  $('metadata').textContent = `${metadata.place_count.toLocaleString('en-CA')} place names · ${metadata.plant_count.toLocaleString('en-CA')} accepted plant taxa${edition} · downloaded ${metadata.retrieved}.`;
  const params = new URLSearchParams(location.search);
  if (params.has('lat') && params.has('lon')) {
    $('latitude').value = params.get('lat'); $('longitude').value = params.get('lon');
    $('place').value = params.get('place') || 'Selected point';
    $('zone-result').textContent = 'Press Check zone to query this point.';
  }
  if (params.has('plant')) $('plant-query').value = params.get('plant');
  if (params.has('province')) $('province').value = params.get('province');
  renderPlants();
} catch { $('plant-status').textContent = 'The saved plant data could not be loaded. Reload to try again.'; }
