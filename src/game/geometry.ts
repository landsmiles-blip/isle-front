import type { LevelConfig, Point2D, RegionSliceDef } from './types';

export interface PolygonBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export function getPolygonsBounds(polys: readonly (readonly Point2D[])[]): PolygonBounds {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const poly of polys) {
    for (const pt of poly) {
      if (pt[0] < minX) minX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] > maxY) maxY = pt[1];
    }
  }

  if (!Number.isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 1, maxY: 1, width: 1, height: 1, cx: 0.5, cy: 0.5 };
  }

  const width = Math.max(0.001, maxX - minX);
  const height = Math.max(0.001, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
  };
}

/**
 * Uniform-aspect affine mapping from a region macro-slice's bounding box
 * to the active sub-map's bounding box so neighboring slices border naturally.
 */
export function transformPointBetweenBounds(
  pt: Point2D,
  src: PolygonBounds,
  dst: PolygonBounds,
): Point2D {
  const scale = Math.min(dst.width / src.width, dst.height / src.height);
  return [
    dst.cx + (pt[0] - src.cx) * scale,
    dst.cy + (pt[1] - src.cy) * scale,
  ];
}

/**
 * Clips a convex polygon against the half-plane (p - m) . n >= 0.
 */
export function clipPolygonHalfPlane(
  poly: readonly Point2D[],
  mx: number,
  my: number,
  nx: number,
  ny: number,
): Point2D[] {
  if (poly.length === 0) {
    return [];
  }

  const out: Point2D[] = [];
  const count = poly.length;

  for (let i = 0; i < count; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % count];
    const da = (a[0] - mx) * nx + (a[1] - my) * ny;
    const db = (b[0] - mx) * nx + (b[1] - my) * ny;
    const insideA = da >= -1e-9;
    const insideB = db >= -1e-9;

    if (insideA && insideB) {
      out.push(b);
    } else if (insideA && !insideB) {
      const denom = da - db;
      const t = Math.abs(denom) < 1e-9 ? 0 : da / denom;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    } else if (!insideA && insideB) {
      const denom = da - db;
      const t = Math.abs(denom) < 1e-9 ? 0 : da / denom;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      out.push(b);
    }
  }

  return out;
}

/**
 * Computes Voronoi polygons for seeds sharing one landmass inside a generous
 * normalized bounding box (later clipped by the landmass coastline path).
 */
export function computeVoronoiForLandmass(
  seeds: ReadonlyArray<{ id: string; nx: number; ny: number }>,
): Map<string, Point2D[]> {
  const result = new Map<string, Point2D[]>();
  const baseBounds: Point2D[] = [
    [-0.08, -0.08],
    [1.08, -0.08],
    [1.08, 1.08],
    [-0.08, 1.08],
  ];

  for (let i = 0; i < seeds.length; i++) {
    const seed = seeds[i];
    let cell: Point2D[] = baseBounds;

    for (let j = 0; j < seeds.length; j++) {
      if (i === j) {
        continue;
      }
      const other = seeds[j];
      const mx = (seed.nx + other.nx) * 0.5;
      const my = (seed.ny + other.ny) * 0.5;
      // Normal pointing toward `seed`
      const nx = seed.nx - other.nx;
      const ny = seed.ny - other.ny;
      if (nx === 0 && ny === 0) {
        continue;
      }
      cell = clipPolygonHalfPlane(cell, mx, my, nx, ny);
      if (cell.length === 0) {
        break;
      }
    }

    result.set(seed.id, cell);
  }

  return result;
}

/**
 * Standard ray-casting point-in-polygon test.
 */
export function pointInPolygon(x: number, y: number, poly: readonly Point2D[]): boolean {
  if (poly.length < 3) {
    return false;
  }

  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];

    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * Computes Voronoi territory cells grouped independently per landmassIndex.
 */
export function computeLevelVoronoi(level: LevelConfig): Map<string, Point2D[]> {
  const grouped = new Map<number, Array<{ id: string; nx: number; ny: number }>>();
  for (const island of level.islands) {
    const list = grouped.get(island.landmassIndex) ?? [];
    list.push({ id: island.id, nx: island.nx, ny: island.ny });
    grouped.set(island.landmassIndex, list);
  }

  const allCells = new Map<string, Point2D[]>();
  for (const seeds of grouped.values()) {
    const cells = computeVoronoiForLandmass(seeds);
    for (const [id, poly] of cells.entries()) {
      allCells.set(id, poly);
    }
  }
  return allCells;
}

function hashEdgeSigned(a: Point2D, b: Point2D, seed: number): {
  offsetNorm: number;
  nx: number;
  ny: number;
  len: number;
} {
  const forward = a[0] < b[0] || (a[0] === b[0] && a[1] <= b[1]);
  const p0 = forward ? a : b;
  const p1 = forward ? b : a;

  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-6) {
    return { offsetNorm: 0, nx: 0, ny: 0, len: 0 };
  }

  // Canonical quantized endpoints ensure shared edges produce identical displacement
  const q0x = Math.round(p0[0] * 10000);
  const q0y = Math.round(p0[1] * 10000);
  const q1x = Math.round(p1[0] * 10000);
  const q1y = Math.round(p1[1] * 10000);
  const h =
    Math.sin(q0x * 12.9898 + q0y * 78.233 + q1x * 37.719 + q1y * 93.173 + seed * 19.19) *
    43758.5453123;
  const unit01 = h - Math.floor(h);
  const offsetNorm = (unit01 - 0.5) * 2; // [-1, 1]

  return {
    offsetNorm,
    nx: -dy / len,
    ny: dx / len,
    len,
  };
}

/**
 * Subdivides a polygon using deterministic canonical-edge midpoint displacement
 * so adjacent polygons sharing an edge produce identical organic curves.
 */
export function subdivideOrganicPolygon(
  poly: readonly Point2D[],
  seed: number,
  roughness = 0.14,
  iterations = 3,
): Point2D[] {
  if (poly.length < 3) {
    return [...poly];
  }

  let current: Point2D[] = [...poly];
  for (let iter = 0; iter < iterations; iter++) {
    const next: Point2D[] = [];
    const iterRoughness = roughness * Math.pow(0.62, iter);

    for (let i = 0; i < current.length; i++) {
      const a = current[i];
      const b = current[(i + 1) % current.length];
      next.push(a);

      const { offsetNorm, nx, ny, len } = hashEdgeSigned(a, b, seed + iter * 97);
      if (len >= 0.018) {
        const amp = Math.min(0.028, len * iterRoughness);
        const mx = (a[0] + b[0]) * 0.5 + nx * amp * offsetNorm;
        const my = (a[1] + b[1]) * 0.5 + ny * amp * offsetNorm;
        next.push([mx, my]);
      }
    }
    current = next;
  }

  return current;
}

export interface OrganicRegionSlice {
  levelId: number;
  macroPolygon: Point2D[];
  extraPolygons: Point2D[][];
}

export function buildOrganicContinentSlices(
  slices: readonly RegionSliceDef[],
  regionSeed: number,
): OrganicRegionSlice[] {
  return slices.map((slice) => ({
    levelId: slice.levelId,
    macroPolygon: subdivideOrganicPolygon(slice.macroPolygon, regionSeed, 0.15, 3),
    extraPolygons: (slice.extraPolygons ?? []).map((p, idx) =>
      subdivideOrganicPolygon(p, regionSeed + slice.levelId * 31 + idx * 7, 0.14, 3),
    ),
  }));
}

export function computeOrganicLevelVoronoi(level: LevelConfig): Map<string, Point2D[]> {
  const baseCells = computeLevelVoronoi(level);
  const organic = new Map<string, Point2D[]>();
  const seedBase = level.id * 503 + level.regionId * 71;

  for (const [id, poly] of baseCells.entries()) {
    organic.set(id, subdivideOrganicPolygon(poly, seedBase, 0.11, 2));
  }
  return organic;
}
