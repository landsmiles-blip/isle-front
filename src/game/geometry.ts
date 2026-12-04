import type { LevelConfig, Point2D } from './types';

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
