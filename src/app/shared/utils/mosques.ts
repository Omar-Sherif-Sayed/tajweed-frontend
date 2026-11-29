/**
 * Nearby mosques (F46) — the arithmetic, all in the browser: the visitor's place never leaves the device; the backend
 * is asked only for the half-degree squares around it (≈ 110 km together).
 */

/** The Earth's mean radius, km. */
const EARTH_KM = 6371.0088;

/**
 * The square a point lies in, as the backend writes it: its south-west corner times two.
 *
 * @param lat latitude
 * @param lon longitude
 * @returns `latIndex:lonIndex`
 */
export function cellKey(lat: number, lon: number): string {
  return `${Math.min(179, Math.floor(lat * 2))}:${Math.min(359, Math.floor(lon * 2))}`;
}

/**
 * The 2 × 2 squares around a point: its own and the neighbours on its nearer sides, so a mosque up to ~27 km away is
 * always among them, whichever side it lies on.
 *
 * @param lat latitude
 * @param lon longitude
 * @returns four square keys
 */
export function cellsAround(lat: number, lon: number): string[] {
  const r = Math.floor(lat * 2);
  const c = Math.floor(lon * 2);
  const r2 = lat * 2 - r < 0.5 ? r - 1 : r + 1;
  const c2 = lon * 2 - c < 0.5 ? c - 1 : c + 1;
  const rows = [r, r2].filter((x) => x >= -180 && x <= 179);
  const cols = [c, c2].map((x) => (x > 359 ? x - 720 : x < -360 ? x + 720 : x));
  return rows.flatMap((row) => cols.map((col) => `${row}:${col}`));
}

/**
 * The distance between two points on the Earth (haversine).
 *
 * @param lat1 first latitude
 * @param lon1 first longitude
 * @param lat2 second latitude
 * @param lon2 second longitude
 * @returns kilometres
 */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * The direction from one point to another, clockwise from true north.
 *
 * @param lat1 from latitude
 * @param lon1 from longitude
 * @param lat2 to latitude
 * @param lon2 to longitude
 * @returns degrees, 0 to 359
 */
export function bearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
  const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) - Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
  return Math.round(((Math.atan2(y, x) / rad) + 360) % 360) % 360;
}

/** The eight points of the compass, clockwise from north — the text keys' suffixes. */
export const COMPASS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;

/**
 * The compass point nearest a direction.
 *
 * @param degrees clockwise from north
 * @returns one of {@link COMPASS}
 */
export function compassPoint(degrees: number): (typeof COMPASS)[number] {
  return COMPASS[Math.round((((degrees % 360) + 360) % 360) / 45) % 8];
}
