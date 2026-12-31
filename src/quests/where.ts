import places from './places.json';

export type PlaceKind = 'school' | 'library' | 'park';
const SCHOOL: [string, number, number, number][] = [['GISW', 39.0103, -77.1772, 190]];
const LISTS = { school: SCHOOL, ...(places as unknown as Record<'library' | 'park', [string, number, number, number][]>) };
export function metres(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const k = Math.PI / 180, x = (bLon - aLon) * k * Math.cos(((aLat + bLat) / 2) * k), y = (bLat - aLat) * k;
  return Math.hypot(x, y) * 6_371_000;
}
/** The place of this kind the player is at, or the closest one and how far away it is */
export function nearest(kind: PlaceKind, lat: number, lon: number, accuracy: number): { name: string; away: number } {
  return LISTS[kind].map(([name, pLat, pLon, r]) => ({ name, away: Math.max(0, metres(lat, lon, pLat, pLon) - r - Math.min(accuracy, 100)) })).sort((a, b) => a.away - b.away)[0]!;
}
/** Asks for the position twice, 6 seconds apart. It is compared on this device and then forgotten. */
export async function locate(kind: PlaceKind): Promise<{ name: string; away: number } | 'denied' | 'vague'> {
  const ask = () => new Promise<GeolocationPosition>((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 }));
  try {
    const first = await ask();
    await new Promise((ok) => setTimeout(ok, 6000));
    const second = await ask(), { latitude, longitude, accuracy } = second.coords;
    if (accuracy > 250) return 'vague';
    // Nobody travels 400 metres in six seconds.
    if (metres(first.coords.latitude, first.coords.longitude, latitude, longitude) > 400 + first.coords.accuracy) return 'vague';
    return nearest(kind, latitude, longitude, accuracy);
  } catch { return 'denied'; }
}
