import { gkToLonLat, lonLatToGk, tilesForBounds, tileBboxGk, isTileInRange, MAX_TILES } from "./geo";

describe("proyección EPSG:22185", () => {
  it("un punto del centro de Rosario cae en Rosario", () => {
    const [lon, lat] = gkToLonLat([5438500, 6355600]);
    expect(lon).toBeGreaterThan(-60.7);
    expect(lon).toBeLessThan(-60.6);
    expect(lat).toBeGreaterThan(-33.0);
    expect(lat).toBeLessThan(-32.9);
  });

  it("ida y vuelta", () => {
    const p: [number, number] = [5438500, 6355600];
    const [x, y] = lonLatToGk(gkToLonLat(p));
    expect(Math.abs(x - p[0])).toBeLessThan(0.01);
    expect(Math.abs(y - p[1])).toBeLessThan(0.01);
  });
});

describe("tiles", () => {
  it("tileBboxGk", () => {
    expect(tileBboxGk(10877, 12711)).toEqual([5438500, 6355500, 5439000, 6356000]);
  });

  it("un bbox chico en el centro da pocos tiles dentro de rango", () => {
    const t = tilesForBounds({ west: -60.643, south: -32.953, east: -60.637, north: -32.947 });
    expect(t.length).toBeGreaterThanOrEqual(1);
    expect(t.length).toBeLessThanOrEqual(4);
    for (const { tx, ty } of t) expect(isTileInRange(tx, ty)).toBe(true);
  });

  it("un bbox de toda la ciudad no pide tiles", () => {
    expect(tilesForBounds({ west: -60.8, south: -33.05, east: -60.6, north: -32.85 })).toEqual([]);
  });

  it("nunca excede MAX_TILES", () => {
    const t = tilesForBounds({ west: -60.66, south: -32.96, east: -60.63, north: -32.94 });
    expect(t.length).toBeLessThanOrEqual(MAX_TILES);
  });

  it("isTileInRange rechaza tiles fuera de Rosario", () => {
    expect(isTileInRange(1, 1)).toBe(false);
    expect(isTileInRange(10877, 12711)).toBe(true);
  });

  it("un viewport de escritorio 2200×1440 px a zoom 17 (~1 m/px) carga parcelas", () => {
    // ~0.0236° de longitud × ~0.0129° de latitud en el centro de Rosario
    for (const [lon, lat] of [[-60.6393, -32.9468], [-60.651, -32.955], [-60.66, -32.94]]) {
      const t = tilesForBounds({ west: lon - 0.0118, east: lon + 0.0118, south: lat - 0.0065, north: lat + 0.0065 });
      expect(t.length).toBeGreaterThan(0);
    }
  });
});
