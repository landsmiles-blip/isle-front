import {
  buildOrganicContinentSlices,
  getPolygonsBounds,
  transformPointBetweenBounds,
} from './geometry';
import type {
  IslandConfig,
  LevelConfig,
  Point2D,
  RegionContinentDef,
  RegionId,
} from './types';

export const REGION_CONTINENTS: readonly RegionContinentDef[] = [
  {
    regionId: 1,
    regionName: 'Arcadia',
    regionSeed: 101,
    levelIds: [1, 2, 3],
    slices: [
      {
        // Broad western sweep
        levelId: 1,
        macroPolygon: [
          [0.05, 0.82],
          [0.03, 0.62],
          [0.09, 0.46],
          [0.28, 0.43],
          [0.48, 0.46],
          [0.54, 0.64],
          [0.50, 0.80],
          [0.36, 0.91],
          [0.16, 0.90],
        ],
      },
      {
        levelId: 2,
        macroPolygon: [
          [0.09, 0.46],
          [0.07, 0.25],
          [0.23, 0.09],
          [0.46, 0.09],
          [0.62, 0.14],
          [0.64, 0.36],
          [0.48, 0.46],
          [0.28, 0.43],
        ],
        extraPolygons: [
          [
            [0.00, 0.41],
            [0.08, 0.40],
            [0.09, 0.53],
            [0.01, 0.54],
          ],
        ],
      },
      {
        levelId: 3,
        macroPolygon: [
          [0.62, 0.14],
          [0.82, 0.16],
          [0.95, 0.36],
          [0.93, 0.60],
          [0.84, 0.80],
          [0.64, 0.88],
          [0.50, 0.80],
          [0.54, 0.64],
          [0.48, 0.46],
          [0.64, 0.36],
        ],
      },
    ],
  },
  {
    regionId: 2,
    regionName: 'Solaria',
    regionSeed: 202,
    levelIds: [4, 5, 6],
    slices: [
      {
        // Western shoulder (Africa-like western curve)
        levelId: 4,
        macroPolygon: [
          [0.05, 0.72],
          [0.03, 0.40],
          [0.10, 0.15],
          [0.38, 0.09],
          [0.54, 0.22],
          [0.50, 0.48],
          [0.44, 0.70],
          [0.26, 0.84],
          [0.11, 0.82],
        ],
      },
      {
        // Eastern horn & Solaria Citadel plateau
        levelId: 5,
        macroPolygon: [
          [0.54, 0.22],
          [0.72, 0.12],
          [0.91, 0.20],
          [0.97, 0.39],
          [0.84, 0.58],
          [0.64, 0.58],
          [0.50, 0.48],
        ],
      },
      {
        // Southern-tapered cape
        levelId: 6,
        macroPolygon: [
          [0.44, 0.70],
          [0.50, 0.48],
          [0.64, 0.58],
          [0.84, 0.58],
          [0.92, 0.74],
          [0.76, 0.94],
          [0.55, 0.96],
          [0.39, 0.85],
        ],
      },
    ],
  },
  {
    regionId: 3,
    regionName: 'Veridia',
    regionSeed: 303,
    levelIds: [7, 8, 9, 10],
    slices: [
      {
        levelId: 7,
        macroPolygon: [
          [0.07, 0.46],
          [0.09, 0.20],
          [0.28, 0.09],
          [0.50, 0.11],
          [0.52, 0.34],
          [0.46, 0.48],
          [0.24, 0.52],
        ],
      },
      {
        // Sprawling eastern plateau + offshore island
        levelId: 8,
        macroPolygon: [
          [0.50, 0.11],
          [0.75, 0.08],
          [0.95, 0.19],
          [0.97, 0.43],
          [0.72, 0.50],
          [0.46, 0.48],
          [0.52, 0.34],
        ],
        extraPolygons: [
          [
            [0.87, 0.49],
            [0.97, 0.50],
            [0.96, 0.61],
            [0.86, 0.60],
          ],
        ],
      },
      {
        levelId: 9,
        macroPolygon: [
          [0.07, 0.46],
          [0.24, 0.52],
          [0.46, 0.48],
          [0.50, 0.70],
          [0.48, 0.90],
          [0.20, 0.90],
          [0.08, 0.72],
        ],
      },
      {
        levelId: 10,
        macroPolygon: [
          [0.46, 0.48],
          [0.72, 0.50],
          [0.94, 0.44],
          [0.92, 0.74],
          [0.76, 0.90],
          [0.48, 0.90],
          [0.50, 0.70],
        ],
        extraPolygons: [
          [
            [0.37, 0.60],
            [0.46, 0.60],
            [0.46, 0.74],
            [0.37, 0.74],
          ],
          [
            [0.93, 0.57],
            [1.03, 0.57],
            [1.03, 0.73],
            [0.93, 0.73],
          ],
        ],
      },
    ],
  },
  {
    regionId: 4,
    regionName: 'Borealis',
    regionSeed: 404,
    levelIds: [11, 12, 13, 14],
    slices: [
      {
        // Twin western peninsulas
        levelId: 11,
        macroPolygon: [
          [0.07, 0.82],
          [0.05, 0.56],
          [0.18, 0.44],
          [0.36, 0.46],
          [0.48, 0.54],
          [0.46, 0.76],
          [0.34, 0.90],
          [0.15, 0.89],
        ],
      },
      {
        // Narrow northern isthmus + northwest maritime isle
        levelId: 12,
        macroPolygon: [
          [0.18, 0.44],
          [0.14, 0.24],
          [0.30, 0.10],
          [0.50, 0.12],
          [0.54, 0.30],
          [0.48, 0.54],
          [0.36, 0.46],
        ],
        extraPolygons: [
          [
            [0.03, 0.34],
            [0.13, 0.32],
            [0.14, 0.45],
            [0.04, 0.47],
          ],
        ],
      },
      {
        // Ringed southern sea-fortress arc + inner sea island
        levelId: 13,
        macroPolygon: [
          [0.48, 0.54],
          [0.68, 0.52],
          [0.92, 0.54],
          [0.94, 0.74],
          [0.80, 0.88],
          [0.58, 0.86],
          [0.46, 0.76],
        ],
        extraPolygons: [
          [
            [0.52, 0.89],
            [0.66, 0.89],
            [0.65, 0.99],
            [0.51, 0.99],
          ],
        ],
      },
      {
        // Borealis Grand Finale: Nordic crest + 2 Baltic harbor islands
        levelId: 14,
        macroPolygon: [
          [0.50, 0.12],
          [0.70, 0.08],
          [0.90, 0.16],
          [0.93, 0.36],
          [0.92, 0.54],
          [0.68, 0.52],
          [0.48, 0.54],
          [0.54, 0.30],
        ],
        extraPolygons: [
          [
            [0.93, 0.14],
            [1.04, 0.14],
            [1.04, 0.29],
            [0.93, 0.29],
          ],
          [
            [0.94, 0.39],
            [1.05, 0.39],
            [1.05, 0.54],
            [0.94, 0.54],
          ],
        ],
      },
    ],
  },
];

export function getRegionContinent(regionId: RegionId): RegionContinentDef {
  return REGION_CONTINENTS.find((c) => c.regionId === regionId) ?? REGION_CONTINENTS[0];
}

const PLAYFIELD_DST_BOUNDS = {
  minX: 0.13,
  minY: 0.13,
  maxX: 0.87,
  maxY: 0.87,
  width: 0.74,
  height: 0.74,
  cx: 0.5,
  cy: 0.5,
};

function buildSliceGeometry(
  regionId: RegionId,
  levelId: number,
  macroIslands: IslandConfig[],
): { landmasses: Point2D[][]; islands: IslandConfig[] } {
  const continent = getRegionContinent(regionId);
  const organicSlices = buildOrganicContinentSlices(continent.slices, continent.regionSeed);
  const slice = organicSlices.find((s) => s.levelId === levelId);
  if (!slice) {
    return {
      landmasses: [[[0.15, 0.15], [0.85, 0.15], [0.85, 0.85], [0.15, 0.85]]],
      islands: macroIslands,
    };
  }
  const polys = [slice.macroPolygon, ...slice.extraPolygons];
  const srcBounds = getPolygonsBounds(polys);
  const landmasses = polys.map((poly) =>
    poly.map((pt) => transformPointBetweenBounds(pt, srcBounds, PLAYFIELD_DST_BOUNDS)),
  );
  const islands = macroIslands.map((isl) => {
    const [nx, ny] = transformPointBetweenBounds([isl.nx, isl.ny], srcBounds, PLAYFIELD_DST_BOUNDS);
    return { ...isl, nx, ny };
  });
  return { landmasses, islands };
}

function makeLevel(
  cfg: Omit<LevelConfig, 'landmasses' | 'islands'> & { macroIslands: IslandConfig[] },
): LevelConfig {
  const { macroIslands, ...rest } = cfg;
  const geom = buildSliceGeometry(cfg.regionId, cfg.id, macroIslands);
  return {
    ...rest,
    landmasses: geom.landmasses,
    islands: geom.islands,
  };
}

export const LEVELS: readonly LevelConfig[] = [
  // ===========================================================================
  // REGION 1: ARCADIA (Levels 1–3) — AI Regen 1.00/s
  // ===========================================================================

  // LEVEL 1: Arcadia Coast — 7 organic provinces, <2.5s first capture on n1 (4)
  makeLevel({
    id: 1,
    regionId: 1,
    regionName: 'Arcadia',
    subStageIndex: 1,
    subStageTotal: 3,
    opensHubAfterWin: false,
    name: 'Arcadia Coast',
    subtitle: 'Seize the coast and sweep north',
    isBoss: false,
    onboardingTargetId: 'n1',
    aiFactions: [
      {
        faction: 'red',
        personality: 'expander',
        intervalMin: 5.5,
        intervalMax: 7.5,
        minTroopsToSend: 10,
        initialDelay: 8.5,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.19, ny: 0.78, radius: 60, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.0, shapeSeed: 101 },
      { id: 'n1', landmassIndex: 0, nx: 0.19, ny: 0.69, radius: 56, faction: 'neutral', type: 'standard', initialTroops: 4, maxTroops: 65, regenRate: 1.0, shapeSeed: 102 },
      { id: 'n2', landmassIndex: 0, nx: 0.34, ny: 0.80, radius: 56, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.0, shapeSeed: 103 },
      { id: 'n3', landmassIndex: 0, nx: 0.32, ny: 0.64, radius: 58, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.0, shapeSeed: 104 },
      { id: 'n4', landmassIndex: 0, nx: 0.44, ny: 0.70, radius: 56, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.0, shapeSeed: 105 },
      { id: 'n5', landmassIndex: 0, nx: 0.25, ny: 0.52, radius: 56, faction: 'neutral', type: 'standard', initialTroops: 6, maxTroops: 65, regenRate: 1.0, shapeSeed: 106 },
      { id: 'e1', landmassIndex: 0, nx: 0.42, ny: 0.54, radius: 60, faction: 'red', type: 'standard', initialTroops: 11, maxTroops: 65, regenRate: 1.0, shapeSeed: 107 },
    ],
  }),

  // LEVEL 2: Twin Bays — 8 organic provinces (mainland + offshore Harbor island)
  makeLevel({
    id: 2,
    regionId: 1,
    regionName: 'Arcadia',
    subStageIndex: 2,
    subStageTotal: 3,
    opensHubAfterWin: false,
    name: 'Twin Bays',
    subtitle: 'Control the offshore Harbor to outpace rivals',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'expander',
        intervalMin: 5.5,
        intervalMax: 7.5,
        minTroopsToSend: 10,
        initialDelay: 6.0,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 5.8,
        intervalMax: 7.5,
        minTroopsToSend: 10,
        initialDelay: 6.5,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.24, ny: 0.37, radius: 60, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.0, shapeSeed: 201 },
      { id: 'n1', landmassIndex: 1, nx: 0.055, ny: 0.48, radius: 50, faction: 'neutral', type: 'harbor', initialTroops: 5, maxTroops: 65, regenRate: 1.0, shapeSeed: 202 },
      { id: 'n2', landmassIndex: 0, nx: 0.18, ny: 0.26, radius: 56, faction: 'neutral', type: 'standard', initialTroops: 6, maxTroops: 65, regenRate: 1.0, shapeSeed: 203 },
      { id: 'n3', landmassIndex: 0, nx: 0.36, ny: 0.29, radius: 58, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.0, shapeSeed: 204 },
      { id: 'n4', landmassIndex: 0, nx: 0.42, ny: 0.39, radius: 56, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.0, shapeSeed: 205 },
      { id: 'n5', landmassIndex: 0, nx: 0.40, ny: 0.18, radius: 56, faction: 'neutral', type: 'fortress', initialTroops: 8, maxTroops: 65, regenRate: 1.0, shapeSeed: 206 },
      { id: 'g1', landmassIndex: 0, nx: 0.27, ny: 0.18, radius: 60, faction: 'green', type: 'standard', initialTroops: 12, maxTroops: 65, regenRate: 1.0, shapeSeed: 207 },
      { id: 'r1', landmassIndex: 0, nx: 0.56, ny: 0.24, radius: 60, faction: 'red', type: 'standard', initialTroops: 12, maxTroops: 65, regenRate: 1.0, shapeSeed: 208 },
    ],
  }),

  // LEVEL 3: Arcadia Isthmus — 9 organic provinces
  makeLevel({
    id: 3,
    regionId: 1,
    regionName: 'Arcadia',
    subStageIndex: 3,
    subStageTotal: 3,
    opensHubAfterWin: true,
    name: 'Arcadia Isthmus',
    subtitle: 'Hold the central Fortress choke point',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 5.2,
        intervalMax: 7.0,
        minTroopsToSend: 10,
        initialDelay: 6.0,
      },
      {
        faction: 'green',
        personality: 'expander',
        intervalMin: 5.4,
        intervalMax: 7.2,
        minTroopsToSend: 10,
        initialDelay: 6.4,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.65, ny: 0.79, radius: 58, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.0, shapeSeed: 301 },
      { id: 'n1', landmassIndex: 0, nx: 0.61, ny: 0.64, radius: 54, faction: 'neutral', type: 'harbor', initialTroops: 5, maxTroops: 65, regenRate: 1.0, shapeSeed: 302 },
      { id: 'n2', landmassIndex: 0, nx: 0.78, ny: 0.69, radius: 54, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.0, shapeSeed: 303 },
      { id: 'n3', landmassIndex: 0, nx: 0.70, ny: 0.52, radius: 58, faction: 'neutral', type: 'fortress', initialTroops: 9, maxTroops: 65, regenRate: 1.0, shapeSeed: 304 },
      { id: 'n4', landmassIndex: 0, nx: 0.85, ny: 0.54, radius: 54, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.0, shapeSeed: 305 },
      { id: 'n5', landmassIndex: 0, nx: 0.72, ny: 0.37, radius: 54, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.0, shapeSeed: 306 },
      { id: 'n6', landmassIndex: 0, nx: 0.56, ny: 0.45, radius: 54, faction: 'neutral', type: 'fortress', initialTroops: 9, maxTroops: 65, regenRate: 1.0, shapeSeed: 307 },
      { id: 'r1', landmassIndex: 0, nx: 0.68, ny: 0.22, radius: 58, faction: 'red', type: 'standard', initialTroops: 14, maxTroops: 65, regenRate: 1.0, shapeSeed: 308 },
      { id: 'g1', landmassIndex: 0, nx: 0.85, ny: 0.34, radius: 58, faction: 'green', type: 'standard', initialTroops: 13, maxTroops: 65, regenRate: 1.0, shapeSeed: 309 },
    ],
  }),

  // ===========================================================================
  // REGION 2: SOLARIA (Levels 4–6, Boss at 5) — AI Regen 1.15/s
  // ===========================================================================

  // LEVEL 4: Sunward Peninsulas — 10 organic provinces (Breather, 1v2)
  makeLevel({
    id: 4,
    regionId: 2,
    regionName: 'Solaria',
    subStageIndex: 1,
    subStageTotal: 3,
    opensHubAfterWin: false,
    name: 'Sunward Peninsulas',
    subtitle: 'Anchor the central coves before pushing north',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 5.0,
        intervalMax: 6.8,
        minTroopsToSend: 10,
        initialDelay: 5.0,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 5.2,
        intervalMax: 7.0,
        minTroopsToSend: 10,
        initialDelay: 5.4,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.22, ny: 0.74, radius: 56, faction: 'player', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.15, shapeSeed: 401 },
      { id: 'n1', landmassIndex: 0, nx: 0.14, ny: 0.59, radius: 52, faction: 'neutral', type: 'standard', initialTroops: 5, maxTroops: 65, regenRate: 1.15, shapeSeed: 402 },
      { id: 'n2', landmassIndex: 0, nx: 0.35, ny: 0.67, radius: 52, faction: 'neutral', type: 'standard', initialTroops: 6, maxTroops: 65, regenRate: 1.15, shapeSeed: 403 },
      { id: 'n3', landmassIndex: 0, nx: 0.26, ny: 0.56, radius: 52, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.15, shapeSeed: 404 },
      { id: 'n4', landmassIndex: 0, nx: 0.39, ny: 0.50, radius: 54, faction: 'neutral', type: 'fortress', initialTroops: 9, maxTroops: 65, regenRate: 1.15, shapeSeed: 405 },
      { id: 'n5', landmassIndex: 0, nx: 0.14, ny: 0.41, radius: 52, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.15, shapeSeed: 406 },
      { id: 'n6', landmassIndex: 0, nx: 0.28, ny: 0.39, radius: 54, faction: 'neutral', type: 'fortress', initialTroops: 10, maxTroops: 65, regenRate: 1.15, shapeSeed: 407 },
      { id: 'n7', landmassIndex: 0, nx: 0.34, ny: 0.21, radius: 52, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.15, shapeSeed: 408 },
      { id: 'g1', landmassIndex: 0, nx: 0.18, ny: 0.26, radius: 56, faction: 'green', type: 'standard', initialTroops: 14, maxTroops: 65, regenRate: 1.15, shapeSeed: 409 },
      { id: 'r1', landmassIndex: 0, nx: 0.45, ny: 0.28, radius: 56, faction: 'red', type: 'fortress', initialTroops: 14, maxTroops: 65, regenRate: 1.15, shapeSeed: 410 },
    ],
  }),

  // LEVEL 5: BOSS — Solaria Citadel (11 organic provinces, Red Citadel 34)
  makeLevel({
    id: 5,
    regionId: 2,
    regionName: 'Solaria',
    subStageIndex: 2,
    subStageTotal: 3,
    opensHubAfterWin: false,
    name: 'Solaria Citadel',
    subtitle: 'Topple the central Red Citadel!',
    isBoss: true,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 4.4,
        intervalMax: 6.0,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 4.6,
        intervalMax: 6.2,
        minTroopsToSend: 11,
        initialDelay: 4.4,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'c0', landmassIndex: 0, nx: 0.72, ny: 0.36, radius: 64, faction: 'red', type: 'citadel', initialTroops: 34, maxTroops: 85, regenRate: 1.15, shapeSeed: 501 },
      { id: 'p1', landmassIndex: 0, nx: 0.66, ny: 0.51, radius: 56, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.15, shapeSeed: 502 },
      { id: 'n1', landmassIndex: 0, nx: 0.78, ny: 0.51, radius: 52, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.15, shapeSeed: 503 },
      { id: 'n2', landmassIndex: 0, nx: 0.59, ny: 0.43, radius: 52, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.15, shapeSeed: 504 },
      { id: 'n3', landmassIndex: 0, nx: 0.86, ny: 0.46, radius: 52, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.15, shapeSeed: 505 },
      { id: 'n4', landmassIndex: 0, nx: 0.87, ny: 0.35, radius: 54, faction: 'neutral', type: 'fortress', initialTroops: 10, maxTroops: 65, regenRate: 1.15, shapeSeed: 506 },
      { id: 'n5', landmassIndex: 0, nx: 0.61, ny: 0.30, radius: 52, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.15, shapeSeed: 507 },
      { id: 'n6', landmassIndex: 0, nx: 0.72, ny: 0.20, radius: 52, faction: 'neutral', type: 'fortress', initialTroops: 10, maxTroops: 65, regenRate: 1.15, shapeSeed: 508 },
      { id: 'g1', landmassIndex: 0, nx: 0.60, ny: 0.22, radius: 56, faction: 'green', type: 'standard', initialTroops: 16, maxTroops: 65, regenRate: 1.15, shapeSeed: 509 },
      { id: 'r2', landmassIndex: 0, nx: 0.84, ny: 0.24, radius: 56, faction: 'red', type: 'fortress', initialTroops: 15, maxTroops: 65, regenRate: 1.15, shapeSeed: 510 },
      { id: 'r3', landmassIndex: 0, nx: 0.72, ny: 0.28, radius: 52, faction: 'red', type: 'standard', initialTroops: 14, maxTroops: 65, regenRate: 1.15, shapeSeed: 511 },
    ],
  }),

  // LEVEL 6: Four Winds Reach — 12 organic provinces (4-faction peak)
  makeLevel({
    id: 6,
    regionId: 2,
    regionName: 'Solaria',
    subStageIndex: 3,
    subStageTotal: 3,
    opensHubAfterWin: true,
    name: 'Four Winds Reach',
    subtitle: 'Four rival armies clash across the eastern coast',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 4.3,
        intervalMax: 5.9,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'expander',
        intervalMin: 4.5,
        intervalMax: 6.1,
        minTroopsToSend: 11,
        initialDelay: 4.3,
        coordinatedAttack: true,
      },
      {
        faction: 'purple',
        personality: 'opportunist',
        intervalMin: 4.5,
        intervalMax: 6.1,
        minTroopsToSend: 11,
        initialDelay: 4.6,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.48, ny: 0.80, radius: 54, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.15, shapeSeed: 601 },
      { id: 'n1', landmassIndex: 0, nx: 0.49, ny: 0.68, radius: 50, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.15, shapeSeed: 602 },
      { id: 'n2', landmassIndex: 0, nx: 0.61, ny: 0.83, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.15, shapeSeed: 603 },
      { id: 'n3', landmassIndex: 0, nx: 0.62, ny: 0.72, radius: 54, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.15, shapeSeed: 604 },
      { id: 'n4', landmassIndex: 0, nx: 0.74, ny: 0.75, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.15, shapeSeed: 605 },
      { id: 'n5', landmassIndex: 0, nx: 0.56, ny: 0.62, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.15, shapeSeed: 606 },
      { id: 'n6', landmassIndex: 0, nx: 0.69, ny: 0.64, radius: 50, faction: 'neutral', type: 'harbor', initialTroops: 9, maxTroops: 65, regenRate: 1.15, shapeSeed: 607 },
      { id: 'n7', landmassIndex: 0, nx: 0.82, ny: 0.67, radius: 52, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.15, shapeSeed: 608 },
      { id: 'n8', landmassIndex: 0, nx: 0.74, ny: 0.84, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.15, shapeSeed: 609 },
      { id: 'g1', landmassIndex: 0, nx: 0.52, ny: 0.55, radius: 54, faction: 'green', type: 'standard', initialTroops: 16, maxTroops: 65, regenRate: 1.15, shapeSeed: 610 },
      { id: 'r1', landmassIndex: 0, nx: 0.84, ny: 0.64, radius: 54, faction: 'red', type: 'fortress', initialTroops: 17, maxTroops: 65, regenRate: 1.15, shapeSeed: 611 },
      { id: 'v1', landmassIndex: 0, nx: 0.83, ny: 0.78, radius: 54, faction: 'purple', type: 'harbor', initialTroops: 16, maxTroops: 65, regenRate: 1.15, shapeSeed: 612 },
    ],
  }),

  // ===========================================================================
  // REGION 3: VERIDIA (Levels 7–10, Boss at 10) — AI Regen 1.30/s
  // ===========================================================================

  // LEVEL 7: Verdant Strait — 11 organic provinces (Breather, 1v2)
  makeLevel({
    id: 7,
    regionId: 3,
    regionName: 'Veridia',
    subStageIndex: 1,
    subStageTotal: 4,
    opensHubAfterWin: false,
    name: 'Verdant Strait',
    subtitle: 'Expand across the northern sound before rivals converge',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 4.3,
        intervalMax: 5.9,
        minTroopsToSend: 11,
        initialDelay: 4.5,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 4.5,
        intervalMax: 6.1,
        minTroopsToSend: 11,
        initialDelay: 4.9,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.24, ny: 0.44, radius: 54, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 701 },
      { id: 'n1', landmassIndex: 0, nx: 0.13, ny: 0.39, radius: 50, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.3, shapeSeed: 702 },
      { id: 'n2', landmassIndex: 0, nx: 0.35, ny: 0.42, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 703 },
      { id: 'n3', landmassIndex: 0, nx: 0.24, ny: 0.33, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 704 },
      { id: 'n4', landmassIndex: 0, nx: 0.43, ny: 0.40, radius: 52, faction: 'neutral', type: 'fortress', initialTroops: 9, maxTroops: 65, regenRate: 1.3, shapeSeed: 705 },
      { id: 'n5', landmassIndex: 0, nx: 0.33, ny: 0.30, radius: 52, faction: 'neutral', type: 'fortress', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 706 },
      { id: 'n6', landmassIndex: 0, nx: 0.45, ny: 0.29, radius: 50, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 707 },
      { id: 'n7', landmassIndex: 0, nx: 0.16, ny: 0.26, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 708 },
      { id: 'n8', landmassIndex: 0, nx: 0.30, ny: 0.20, radius: 50, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.3, shapeSeed: 709 },
      { id: 'g1', landmassIndex: 0, nx: 0.22, ny: 0.19, radius: 54, faction: 'green', type: 'fortress', initialTroops: 17, maxTroops: 65, regenRate: 1.3, shapeSeed: 710 },
      { id: 'r1', landmassIndex: 0, nx: 0.43, ny: 0.18, radius: 54, faction: 'red', type: 'standard', initialTroops: 18, maxTroops: 65, regenRate: 1.3, shapeSeed: 711 },
    ],
  }),

  // LEVEL 8: Emerald Sound — 13 organic provinces (4-faction + offshore Harbor)
  makeLevel({
    id: 8,
    regionId: 3,
    regionName: 'Veridia',
    subStageIndex: 2,
    subStageTotal: 4,
    opensHubAfterWin: false,
    name: 'Emerald Sound',
    subtitle: 'Seize the offshore Harbor and pierce the sound',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.9,
        intervalMax: 5.4,
        minTroopsToSend: 11,
        initialDelay: 3.5,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'expander',
        intervalMin: 4.1,
        intervalMax: 5.6,
        minTroopsToSend: 11,
        initialDelay: 3.8,
        coordinatedAttack: true,
      },
      {
        faction: 'purple',
        personality: 'opportunist',
        intervalMin: 4.2,
        intervalMax: 5.6,
        minTroopsToSend: 10,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.56, ny: 0.42, radius: 52, faction: 'player', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 801 },
      { id: 'n1', landmassIndex: 1, nx: 0.905, ny: 0.56, radius: 44, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.3, shapeSeed: 802 },
      { id: 'n2', landmassIndex: 0, nx: 0.65, ny: 0.40, radius: 48, faction: 'neutral', type: 'standard', initialTroops: 6, maxTroops: 65, regenRate: 1.3, shapeSeed: 803 },
      { id: 'n3', landmassIndex: 0, nx: 0.74, ny: 0.42, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 9, maxTroops: 65, regenRate: 1.3, shapeSeed: 804 },
      { id: 'n4', landmassIndex: 0, nx: 0.83, ny: 0.40, radius: 48, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 805 },
      { id: 'n5', landmassIndex: 0, nx: 0.56, ny: 0.30, radius: 48, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 806 },
      { id: 'n6', landmassIndex: 0, nx: 0.67, ny: 0.30, radius: 50, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.3, shapeSeed: 807 },
      { id: 'n7', landmassIndex: 0, nx: 0.77, ny: 0.31, radius: 48, faction: 'neutral', type: 'harbor', initialTroops: 9, maxTroops: 65, regenRate: 1.3, shapeSeed: 808 },
      { id: 'n8', landmassIndex: 0, nx: 0.86, ny: 0.30, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.3, shapeSeed: 809 },
      { id: 'n9', landmassIndex: 0, nx: 0.71, ny: 0.19, radius: 48, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.3, shapeSeed: 810 },
      { id: 'g1', landmassIndex: 0, nx: 0.57, ny: 0.18, radius: 52, faction: 'green', type: 'harbor', initialTroops: 18, maxTroops: 65, regenRate: 1.3, shapeSeed: 811 },
      { id: 'r1', landmassIndex: 0, nx: 0.84, ny: 0.21, radius: 52, faction: 'red', type: 'fortress', initialTroops: 19, maxTroops: 65, regenRate: 1.3, shapeSeed: 812 },
      { id: 'v1', landmassIndex: 0, nx: 0.88, ny: 0.39, radius: 52, faction: 'purple', type: 'standard', initialTroops: 18, maxTroops: 65, regenRate: 1.3, shapeSeed: 813 },
    ],
  }),

  // LEVEL 9: Shattered Bay — 14 organic provinces (4-faction peak)
  makeLevel({
    id: 9,
    regionId: 3,
    regionName: 'Veridia',
    subStageIndex: 3,
    subStageTotal: 4,
    opensHubAfterWin: true,
    name: 'Shattered Bay',
    subtitle: 'Coordinate multi-province waves around the bay',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.8,
        intervalMax: 5.2,
        minTroopsToSend: 11,
        initialDelay: 3.5,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 3.9,
        intervalMax: 5.4,
        minTroopsToSend: 10,
        initialDelay: 3.8,
        coordinatedAttack: true,
      },
      {
        faction: 'purple',
        personality: 'aggressor',
        intervalMin: 3.9,
        intervalMax: 5.4,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.21, ny: 0.82, radius: 50, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 901 },
      { id: 'n1', landmassIndex: 0, nx: 0.30, ny: 0.83, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 902 },
      { id: 'n2', landmassIndex: 0, nx: 0.39, ny: 0.83, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 903 },
      { id: 'n3', landmassIndex: 0, nx: 0.16, ny: 0.72, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 904 },
      { id: 'n4', landmassIndex: 0, nx: 0.26, ny: 0.72, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 905 },
      { id: 'n5', landmassIndex: 0, nx: 0.36, ny: 0.72, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 9, maxTroops: 65, regenRate: 1.3, shapeSeed: 906 },
      { id: 'n6', landmassIndex: 0, nx: 0.44, ny: 0.72, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.3, shapeSeed: 907 },
      { id: 'n7', landmassIndex: 0, nx: 0.15, ny: 0.60, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 908 },
      { id: 'n8', landmassIndex: 0, nx: 0.26, ny: 0.62, radius: 48, faction: 'neutral', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 909 },
      { id: 'n9', landmassIndex: 0, nx: 0.38, ny: 0.62, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.3, shapeSeed: 910 },
      { id: 'n10', landmassIndex: 0, nx: 0.30, ny: 0.54, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 911 },
      { id: 'g1', landmassIndex: 0, nx: 0.15, ny: 0.52, radius: 50, faction: 'green', type: 'standard', initialTroops: 20, maxTroops: 65, regenRate: 1.3, shapeSeed: 912 },
      { id: 'r1', landmassIndex: 0, nx: 0.42, ny: 0.54, radius: 50, faction: 'red', type: 'fortress', initialTroops: 20, maxTroops: 65, regenRate: 1.3, shapeSeed: 913 },
      { id: 'v1', landmassIndex: 0, nx: 0.45, ny: 0.83, radius: 50, faction: 'purple', type: 'standard', initialTroops: 19, maxTroops: 65, regenRate: 1.3, shapeSeed: 914 },
    ],
  }),

  // LEVEL 10: BOSS — Veridia Imperial (15 organic provinces, Grand Citadel 46)
  makeLevel({
    id: 10,
    regionId: 3,
    regionName: 'Veridia',
    subStageIndex: 4,
    subStageTotal: 4,
    opensHubAfterWin: true,
    name: 'Veridia Imperial',
    subtitle: 'Claim the Grand Citadel and unite the world!',
    isBoss: true,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.6,
        intervalMax: 5.0,
        minTroopsToSend: 11,
        initialDelay: 3.5,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 3.8,
        intervalMax: 5.2,
        minTroopsToSend: 11,
        initialDelay: 3.8,
        coordinatedAttack: true,
      },
      {
        faction: 'purple',
        personality: 'aggressor',
        intervalMin: 3.8,
        intervalMax: 5.2,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'c0', landmassIndex: 0, nx: 0.70, ny: 0.68, radius: 60, faction: 'red', type: 'citadel', initialTroops: 46, maxTroops: 95, regenRate: 1.3, shapeSeed: 1001 },
      { id: 'p1', landmassIndex: 0, nx: 0.54, ny: 0.84, radius: 50, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 1002 },
      { id: 'n1', landmassIndex: 1, nx: 0.415, ny: 0.67, radius: 42, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 1003 },
      { id: 'n2', landmassIndex: 2, nx: 0.98, ny: 0.65, radius: 42, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.3, shapeSeed: 1004 },
      { id: 'n3', landmassIndex: 0, nx: 0.64, ny: 0.84, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 1005 },
      { id: 'n4', landmassIndex: 0, nx: 0.74, ny: 0.84, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.3, shapeSeed: 1006 },
      { id: 'n5', landmassIndex: 0, nx: 0.54, ny: 0.74, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.3, shapeSeed: 1007 },
      { id: 'n6', landmassIndex: 0, nx: 0.56, ny: 0.64, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.3, shapeSeed: 1008 },
      { id: 'n7', landmassIndex: 0, nx: 0.64, ny: 0.56, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 1009 },
      { id: 'n8', landmassIndex: 0, nx: 0.78, ny: 0.58, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.3, shapeSeed: 1010 },
      { id: 'n9', landmassIndex: 0, nx: 0.84, ny: 0.68, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.3, shapeSeed: 1011 },
      { id: 'g1', landmassIndex: 0, nx: 0.53, ny: 0.54, radius: 50, faction: 'green', type: 'standard', initialTroops: 22, maxTroops: 65, regenRate: 1.3, shapeSeed: 1012 },
      { id: 'r2', landmassIndex: 0, nx: 0.87, ny: 0.52, radius: 50, faction: 'red', type: 'fortress', initialTroops: 18, maxTroops: 65, regenRate: 1.3, shapeSeed: 1013 },
      { id: 'r3', landmassIndex: 0, nx: 0.74, ny: 0.53, radius: 46, faction: 'red', type: 'standard', initialTroops: 18, maxTroops: 65, regenRate: 1.3, shapeSeed: 1014 },
      { id: 'v1', landmassIndex: 0, nx: 0.80, ny: 0.77, radius: 50, faction: 'purple', type: 'standard', initialTroops: 22, maxTroops: 65, regenRate: 1.3, shapeSeed: 1015 },
    ],
  }),

  // ===========================================================================
  // REGION 4: BOREALIS (Levels 11–14, Boss at 14) — AI Regen 1.35/s
  // ===========================================================================

  // LEVEL 11: Twin Peninsulas — 12 organic provinces (3 factions)
  makeLevel({
    id: 11,
    regionId: 4,
    regionName: 'Borealis',
    subStageIndex: 1,
    subStageTotal: 4,
    opensHubAfterWin: false,
    name: 'Twin Peninsulas',
    subtitle: 'Secure the western cape before rivals cross the strait',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.7,
        intervalMax: 5.1,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'expander',
        intervalMin: 3.9,
        intervalMax: 5.4,
        minTroopsToSend: 11,
        initialDelay: 4.4,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.14, ny: 0.76, radius: 50, faction: 'player', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1101 },
      { id: 'n1', landmassIndex: 0, nx: 0.12, ny: 0.60, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 6, maxTroops: 65, regenRate: 1.35, shapeSeed: 1102 },
      { id: 'n2', landmassIndex: 0, nx: 0.24, ny: 0.81, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 7, maxTroops: 65, regenRate: 1.35, shapeSeed: 1103 },
      { id: 'n3', landmassIndex: 0, nx: 0.22, ny: 0.67, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1104 },
      { id: 'n4', landmassIndex: 0, nx: 0.21, ny: 0.52, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1105 },
      { id: 'n5', landmassIndex: 0, nx: 0.34, ny: 0.78, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1106 },
      { id: 'n6', landmassIndex: 0, nx: 0.32, ny: 0.63, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.35, shapeSeed: 1107 },
      { id: 'n7', landmassIndex: 0, nx: 0.33, ny: 0.51, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1108 },
      { id: 'n8', landmassIndex: 0, nx: 0.42, ny: 0.69, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1109 },
      { id: 'n9', landmassIndex: 0, nx: 0.16, ny: 0.85, radius: 44, faction: 'neutral', type: 'standard', initialTroops: 6, maxTroops: 65, regenRate: 1.35, shapeSeed: 1110 },
      { id: 'g1', landmassIndex: 0, nx: 0.43, ny: 0.57, radius: 50, faction: 'green', type: 'fortress', initialTroops: 20, maxTroops: 65, regenRate: 1.35, shapeSeed: 1111 },
      { id: 'r1', landmassIndex: 0, nx: 0.32, ny: 0.85, radius: 50, faction: 'red', type: 'standard', initialTroops: 21, maxTroops: 65, regenRate: 1.35, shapeSeed: 1112 },
    ],
  }),

  // LEVEL 12: Narrow Isthmus — 13 organic provinces (3 factions + offshore Harbor)
  makeLevel({
    id: 12,
    regionId: 4,
    regionName: 'Borealis',
    subStageIndex: 2,
    subStageTotal: 4,
    opensHubAfterWin: false,
    name: 'Narrow Isthmus',
    subtitle: 'Bridge the northwest archipelago into the frozen neck',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.6,
        intervalMax: 5.0,
        minTroopsToSend: 11,
        initialDelay: 3.8,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 3.8,
        intervalMax: 5.2,
        minTroopsToSend: 11,
        initialDelay: 4.1,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.24, ny: 0.41, radius: 50, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1201 },
      { id: 'n1', landmassIndex: 1, nx: 0.085, ny: 0.395, radius: 42, faction: 'neutral', type: 'harbor', initialTroops: 6, maxTroops: 65, regenRate: 1.35, shapeSeed: 1202 },
      { id: 'n2', landmassIndex: 0, nx: 0.21, ny: 0.29, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.35, shapeSeed: 1203 },
      { id: 'n3', landmassIndex: 0, nx: 0.35, ny: 0.40, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1204 },
      { id: 'n4', landmassIndex: 0, nx: 0.31, ny: 0.28, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.35, shapeSeed: 1205 },
      { id: 'n5', landmassIndex: 0, nx: 0.44, ny: 0.45, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.35, shapeSeed: 1206 },
      { id: 'n6', landmassIndex: 0, nx: 0.43, ny: 0.34, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1207 },
      { id: 'n7', landmassIndex: 0, nx: 0.29, ny: 0.17, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1208 },
      { id: 'n8', landmassIndex: 0, nx: 0.39, ny: 0.20, radius: 48, faction: 'neutral', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1209 },
      { id: 'n9', landmassIndex: 0, nx: 0.48, ny: 0.26, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.35, shapeSeed: 1210 },
      { id: 'n10', landmassIndex: 0, nx: 0.35, ny: 0.15, radius: 44, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1211 },
      { id: 'g1', landmassIndex: 0, nx: 0.48, ny: 0.17, radius: 50, faction: 'green', type: 'fortress', initialTroops: 22, maxTroops: 65, regenRate: 1.35, shapeSeed: 1212 },
      { id: 'r1', landmassIndex: 0, nx: 0.47, ny: 0.40, radius: 50, faction: 'red', type: 'standard', initialTroops: 22, maxTroops: 65, regenRate: 1.35, shapeSeed: 1213 },
    ],
  }),

  // LEVEL 13: Ringed Sea-Fortress — 14 organic provinces (4 factions + southern Sea-Fortress isle)
  makeLevel({
    id: 13,
    regionId: 4,
    regionName: 'Borealis',
    subStageIndex: 3,
    subStageTotal: 4,
    opensHubAfterWin: false,
    name: 'Ringed Sea-Fortress',
    subtitle: 'Anchor the southern sea-fortress and outflank three rivals',
    isBoss: false,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.5,
        intervalMax: 4.9,
        minTroopsToSend: 11,
        initialDelay: 3.5,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'expander',
        intervalMin: 3.7,
        intervalMax: 5.1,
        minTroopsToSend: 11,
        initialDelay: 3.8,
        coordinatedAttack: true,
      },
      {
        faction: 'purple',
        personality: 'opportunist',
        intervalMin: 3.7,
        intervalMax: 5.1,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'p1', landmassIndex: 0, nx: 0.53, ny: 0.75, radius: 48, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1301 },
      { id: 'n1', landmassIndex: 1, nx: 0.585, ny: 0.94, radius: 42, faction: 'neutral', type: 'fortress', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1302 },
      { id: 'n2', landmassIndex: 0, nx: 0.54, ny: 0.60, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 7, maxTroops: 65, regenRate: 1.35, shapeSeed: 1303 },
      { id: 'n3', landmassIndex: 0, nx: 0.63, ny: 0.79, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1304 },
      { id: 'n4', landmassIndex: 0, nx: 0.64, ny: 0.68, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.35, shapeSeed: 1305 },
      { id: 'n5', landmassIndex: 0, nx: 0.65, ny: 0.57, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1306 },
      { id: 'n6', landmassIndex: 0, nx: 0.74, ny: 0.81, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1307 },
      { id: 'n7', landmassIndex: 0, nx: 0.75, ny: 0.70, radius: 48, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.35, shapeSeed: 1308 },
      { id: 'n8', landmassIndex: 0, nx: 0.76, ny: 0.58, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1309 },
      { id: 'n9', landmassIndex: 0, nx: 0.85, ny: 0.69, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.35, shapeSeed: 1310 },
      { id: 'n10', landmassIndex: 0, nx: 0.58, ny: 0.69, radius: 44, faction: 'neutral', type: 'standard', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1311 },
      { id: 'g1', landmassIndex: 0, nx: 0.85, ny: 0.58, radius: 48, faction: 'green', type: 'standard', initialTroops: 22, maxTroops: 65, regenRate: 1.35, shapeSeed: 1312 },
      { id: 'r1', landmassIndex: 0, nx: 0.87, ny: 0.77, radius: 48, faction: 'red', type: 'fortress', initialTroops: 22, maxTroops: 65, regenRate: 1.35, shapeSeed: 1313 },
      { id: 'v1', landmassIndex: 0, nx: 0.79, ny: 0.82, radius: 48, faction: 'purple', type: 'standard', initialTroops: 21, maxTroops: 65, regenRate: 1.35, shapeSeed: 1314 },
    ],
  }),

  // LEVEL 14: BOSS — Borealis Grand Finale (15 organic provinces, 4 factions, Citadel Boss 50 + 2 offshore Harbors)
  makeLevel({
    id: 14,
    regionId: 4,
    regionName: 'Borealis',
    subStageIndex: 4,
    subStageTotal: 4,
    opensHubAfterWin: true,
    name: 'Borealis Crown',
    subtitle: 'Shatter the Northern Citadel to unlock World Tour Tier II!',
    isBoss: true,
    aiFactions: [
      {
        faction: 'red',
        personality: 'aggressor',
        intervalMin: 3.4,
        intervalMax: 4.8,
        minTroopsToSend: 11,
        initialDelay: 3.5,
        coordinatedAttack: true,
      },
      {
        faction: 'green',
        personality: 'opportunist',
        intervalMin: 3.6,
        intervalMax: 5.0,
        minTroopsToSend: 11,
        initialDelay: 3.8,
        coordinatedAttack: true,
      },
      {
        faction: 'purple',
        personality: 'aggressor',
        intervalMin: 3.6,
        intervalMax: 5.0,
        minTroopsToSend: 11,
        initialDelay: 4.0,
        coordinatedAttack: true,
      },
    ],
    macroIslands: [
      { id: 'c0', landmassIndex: 0, nx: 0.73, ny: 0.30, radius: 58, faction: 'red', type: 'citadel', initialTroops: 50, maxTroops: 95, regenRate: 1.35, shapeSeed: 1401 },
      { id: 'p1', landmassIndex: 0, nx: 0.56, ny: 0.46, radius: 48, faction: 'player', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1402 },
      { id: 'n1', landmassIndex: 1, nx: 0.985, ny: 0.215, radius: 42, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1403 },
      { id: 'n2', landmassIndex: 2, nx: 0.995, ny: 0.465, radius: 42, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1404 },
      { id: 'n3', landmassIndex: 0, nx: 0.66, ny: 0.47, radius: 46, faction: 'neutral', type: 'harbor', initialTroops: 8, maxTroops: 65, regenRate: 1.35, shapeSeed: 1405 },
      { id: 'n4', landmassIndex: 0, nx: 0.58, ny: 0.34, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 11, maxTroops: 65, regenRate: 1.35, shapeSeed: 1406 },
      { id: 'n5', landmassIndex: 0, nx: 0.64, ny: 0.22, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1407 },
      { id: 'n6', landmassIndex: 0, nx: 0.75, ny: 0.44, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.35, shapeSeed: 1408 },
      { id: 'n7', landmassIndex: 0, nx: 0.85, ny: 0.39, radius: 46, faction: 'neutral', type: 'standard', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1409 },
      { id: 'n8', landmassIndex: 0, nx: 0.84, ny: 0.27, radius: 46, faction: 'neutral', type: 'fortress', initialTroops: 12, maxTroops: 65, regenRate: 1.35, shapeSeed: 1410 },
      { id: 'n9', landmassIndex: 0, nx: 0.72, ny: 0.14, radius: 44, faction: 'neutral', type: 'harbor', initialTroops: 10, maxTroops: 65, regenRate: 1.35, shapeSeed: 1411 },
      { id: 'n10', landmassIndex: 0, nx: 0.67, ny: 0.37, radius: 44, faction: 'neutral', type: 'standard', initialTroops: 9, maxTroops: 65, regenRate: 1.35, shapeSeed: 1412 },
      { id: 'g1', landmassIndex: 0, nx: 0.55, ny: 0.19, radius: 48, faction: 'green', type: 'standard', initialTroops: 23, maxTroops: 65, regenRate: 1.35, shapeSeed: 1413 },
      { id: 'r2', landmassIndex: 0, nx: 0.84, ny: 0.18, radius: 48, faction: 'red', type: 'fortress', initialTroops: 20, maxTroops: 65, regenRate: 1.35, shapeSeed: 1414 },
      { id: 'v1', landmassIndex: 0, nx: 0.87, ny: 0.48, radius: 48, faction: 'purple', type: 'standard', initialTroops: 23, maxTroops: 65, regenRate: 1.35, shapeSeed: 1415 },
    ],
  }),
];

export const TOTAL_LEVELS = LEVELS.length;

export const LEVEL_1 = LEVELS[0];

export function getLevelByNumber(levelNum: number): LevelConfig {
  const index = Math.max(0, Math.min(LEVELS.length - 1, Math.floor(levelNum) - 1));
  return LEVELS[index];
}
