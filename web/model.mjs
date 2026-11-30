export function normalise(value) { return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en-CA'); }
export function matchesPlant(plant, query) { const text = normalise([plant.name, ...plant.common, ...plant.synonyms].join(' ')); return normalise(query).trim().split(/\s+/).filter(Boolean).every(term => text.includes(term)); }
export function validCoordinates(latitude, longitude) { return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180; }

export function federalMatches(rows, scientific) {
  const key = name => String(name || '').trim().toLocaleLowerCase('en-CA').replace(/\s+/g, ' ');
  if (!scientific) return [];
  return rows.filter(row => ['Plants','Mosses','Lichens'].includes(row[2]) && key(row[3]) === key(scientific));
}
