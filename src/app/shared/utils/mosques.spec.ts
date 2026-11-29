import { bearing, cellKey, cellsAround, compassPoint, distanceKm } from './mosques';

/** Nearby mosques' arithmetic — F46. */
describe('mosques', () => {
  it('names the square as the backend does', () => {
    expect(cellKey(30.0444, 31.2357)).toBe('60:62');
    expect(cellKey(-33.92, 18.42)).toBe('-68:36');
  });

  it('asks the point’s square and its three nearer neighbours', () => {
    // Cairo, in the lower-left quarter of its square: the squares to the south and west
    expect(cellsAround(30.0444, 31.2357).sort()).toEqual(['59:61', '59:62', '60:61', '60:62']);
    // Near the upper-right corner: the squares to the north and east
    expect(cellsAround(30.45, 31.45).sort()).toEqual(['60:62', '60:63', '61:62', '61:63']);
  });

  it('measures distances and directions', () => {
    // Al-Azhar to the Kaaba: about 1,280 km, to the south-east
    const d = distanceKm(30.0458, 31.2627, 21.4225, 39.8262);
    expect(d).toBeGreaterThan(1270);
    expect(d).toBeLessThan(1290);
    expect(compassPoint(bearing(30.0458, 31.2627, 21.4225, 39.8262))).toBe('se');
    expect(bearing(0, 0, 1, 0)).toBe(0);
    expect(bearing(0, 0, 0, 1)).toBe(90);
    expect(compassPoint(350)).toBe('n');
    expect(compassPoint(200)).toBe('s');
  });
});
