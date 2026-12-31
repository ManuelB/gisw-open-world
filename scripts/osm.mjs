// Turns an OpenStreetMap extract into the small plan the game loads.
//   curl "https://api.openstreetmap.org/api/0.6/map.json?bbox=-77.1800,39.0085,-77.1735,39.0128" -o map.json
//   node scripts/osm.mjs map.json
// Coordinates become metres: x to the east, z to the south, origin in the middle of the campus.
import { readFileSync, writeFileSync } from 'node:fs';

const LAT = 39.0105, LON = -77.1769, R = 6378137, RAD = Math.PI / 180;
const { elements } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const nodes = new Map(elements.filter((e) => e.type === 'node').map((n) => [n.id, n]));
const round = (v) => Math.round(v * 10) / 10;
const point = (id) => {
  const n = nodes.get(id);
  return n && [round((n.lon - LON) * RAD * R * Math.cos(LAT * RAD)), round(-(n.lat - LAT) * RAD * R)];
};
const KINDS = [
  ['building', (t) => t.building && !(Number(t.layer) < 0)],
  ['greenroof', (t) => t['building:part'] && t.green_roof],
  ['skylight', (t) => t['building:part:vertical'] === 'skylight' || t.window === 'skylight'],
  ['track', (t) => t.leisure === 'track' && t.area],
  ['pitch', (t) => t.leisure === 'pitch'],
  ['greentop', (t) => t.leisure === 'schoolyard'],
  ['playground', (t) => t.leisure === 'playground'],
  ['parking', (t) => t.amenity === 'parking'],
  ['wood', (t) => t.natural === 'wood'],
  ['scrub', (t) => t.natural === 'scrub'],
  ['mulch', (t) => t.landuse === 'tree_pit' || t.landuse === 'mulch'],
  ['paving', (t) => t['area:highway'] || (t.highway === 'pedestrian' && t.area) || (t.area && /concrete|asphalt/.test(t.surface ?? ''))],
  ['school', (t) => t.amenity === 'school'],
  ['stream', (t) => t.waterway],
  ['road', (t) => ['residential', 'service', 'pedestrian'].includes(t.highway)],
  ['path', (t) => ['footway', 'steps'].includes(t.highway)],
];
const plan = elements.filter((e) => e.type === 'way' && e.tags).flatMap((e) => {
  const kind = KINDS.find(([, test]) => test(e.tags))?.[0];
  const points = e.nodes.map(point).filter(Boolean);
  if (!kind || points.length < 2) return [];
  const { name, sport, surface, highway } = e.tags;
  const levels = Number(e.tags['building:levels']) || undefined;
  return [{ id: e.id, kind, name, sport, surface, highway, levels, points }];
});
const trees = elements.filter((e) => e.type === 'node' && e.tags?.natural === 'tree').map((e) => point(e.id));
writeFileSync('src/world/osm.json', JSON.stringify({ plan, trees }));
console.log(plan.length, 'ways,', trees.length, 'trees');
