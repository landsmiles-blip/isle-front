export type EnemyFaction = 'red' | 'green' | 'purple';

export type Faction = 'player' | EnemyFaction | 'neutral';

export const ENEMY_FACTIONS: readonly EnemyFaction[] = ['red', 'green', 'purple'];

export const ACTIVE_FACTIONS: readonly Faction[] = ['player', 'neutral', 'red', 'green', 'purple'];

export type IslandType = 'standard' | 'fortress' | 'harbor' | 'citadel';

export type AiPersonality = 'expander' | 'opportunist' | 'aggressor';

export type GameState = 'playing' | 'victory' | 'defeat';

export type PinSkinId = 'classic' | 'shield' | 'hex' | 'star';

export const PIN_SKIN_ORDER: readonly PinSkinId[] = ['classic', 'shield', 'hex', 'star'];

export interface UpgradeState {
  startUnitsLvl: number;
  produceSpeedLvl: number;
  coinBonusLvl: number;
}

export type Point2D = readonly [number, number];

export interface RegionSliceDef {
  levelId: number;
  macroPolygon: readonly Point2D[];
  extraPolygons?: readonly (readonly Point2D[])[];
}

export type RegionId = 1 | 2 | 3 | 4;

export type RegionName = 'Arcadia' | 'Solaria' | 'Veridia' | 'Borealis';

export interface RegionContinentDef {
  regionId: RegionId;
  regionName: RegionName;
  regionSeed: number;
  levelIds: readonly number[];
  slices: readonly RegionSliceDef[];
}

export interface AiFactionConfig {
  faction: EnemyFaction;
  personality: AiPersonality;
  intervalMin: number;
  intervalMax: number;
  minTroopsToSend: number;
  initialDelay: number;
  coordinatedAttack?: boolean;
}

export interface IslandConfig {
  id: string;
  landmassIndex: number;
  nx: number;
  ny: number;
  radius: number;
  faction: Faction;
  type: IslandType;
  initialTroops: number;
  maxTroops: number;
  regenRate: number;
  shapeSeed: number;
}

export interface LevelConfig {
  id: number;
  regionId: RegionId;
  regionName: RegionName;
  subStageIndex: number;
  subStageTotal: number;
  opensHubAfterWin: boolean;
  name: string;
  subtitle: string;
  isBoss: boolean;
  landmasses: readonly (readonly Point2D[])[];
  islands: IslandConfig[];
  aiFactions: AiFactionConfig[];
  onboardingTargetId?: string;
}

export interface Island extends IslandConfig {
  troops: number;
  previousFaction: Faction;
  polygon: Point2D[];
  regenProgress: number;
  defenseBuffer: number;
  captureAnim: number;
  captureRipple: number;
  hitAnim: number;
  sendAnim: number;
}

export interface TroopStream {
  id: number;
  faction: Faction;
  sourceId: string;
  targetId: string;
  sourceNx: number;
  sourceNy: number;
  isFast: boolean;
  remainingToSpawn: number;
  spawnTimer: number;
  spawnInterval: number;
  rowsSpawned: number;
}

export interface TroopUnit {
  id: number;
  faction: Faction;
  sourceId: string;
  targetId: string;
  startNx: number;
  startNy: number;
  targetNx: number;
  targetNy: number;
  progress: number;
  speed: number;
  isFast: boolean;
  nx: number;
  ny: number;
  angle: number;
  lateralOffset: number;
  jitterX: number;
  jitterY: number;
  bobPhase: number;
}

export type SimEvent =
  | {
      type: 'launch';
      faction: Faction;
      count: number;
      sourceId: string;
    }
  | {
      type: 'impact';
      faction: Faction;
      targetId: string;
      nx: number;
      ny: number;
      hostile: boolean;
    }
  | {
      type: 'clash';
      nx: number;
      ny: number;
      factionA: Faction;
      factionB: Faction;
    }
  | {
      type: 'capture';
      islandId: string;
      nx: number;
      ny: number;
      radius: number;
      newFaction: Faction;
      previousFaction: Faction;
    }
  | {
      type: 'gameOver';
      outcome: 'victory' | 'defeat';
    };

export interface DragState {
  active: boolean;
  pointerId: number | null;
  selectedSourceIds: string[];
  cursorX: number;
  cursorY: number;
  hoveredTargetId: string | null;
}

export interface FactionBalance {
  islands: Record<Faction, number>;
  troops: Record<Faction, number>;
  activeFactions: Faction[];
}

export interface ViewportTransform {
  viewW: number;
  viewH: number;
  originX: number;
  originY: number;
  playW: number;
  playH: number;
  unitScale: number;
}

/**
 * Computes a safe playfield rectangle inside the full viewport so continents
 * stay comfortably framed in both portrait and landscape with zero black bars.
 */
export function computeViewport(viewW: number, viewH: number): ViewportTransform {
  const safeW = Math.max(1, viewW);
  const safeH = Math.max(1, viewH);
  const topPad = Math.max(76, safeH * 0.095);
  const bottomPad = Math.max(20, safeH * 0.04);
  const sidePad = Math.max(16, safeW * 0.04);

  const availW = Math.max(100, safeW - sidePad * 2);
  const availH = Math.max(100, safeH - topPad - bottomPad);
  const targetAspect = Math.max(0.72, Math.min(1.18, availW / availH));

  let playW = availW;
  let playH = playW / targetAspect;
  if (playH > availH) {
    playH = availH;
    playW = playH * targetAspect;
  }

  const originX = sidePad + (availW - playW) * 0.5;
  const originY = topPad + (availH - playH) * 0.5;
  const unitScale = Math.min(playW, playH) / 1000;

  return {
    viewW: safeW,
    viewH: safeH,
    originX,
    originY,
    playW,
    playH,
    unitScale,
  };
}

export function worldToScreen(
  vp: ViewportTransform,
  nx: number,
  ny: number,
): { x: number; y: number } {
  return {
    x: vp.originX + nx * vp.playW,
    y: vp.originY + ny * vp.playH,
  };
}

export function screenToWorld(
  vp: ViewportTransform,
  x: number,
  y: number,
): { nx: number; ny: number } {
  return {
    nx: (x - vp.originX) / Math.max(1, vp.playW),
    ny: (y - vp.originY) / Math.max(1, vp.playH),
  };
}

export function worldRadiusToScreen(vp: ViewportTransform, radius: number): number {
  return radius * vp.unitScale;
}
