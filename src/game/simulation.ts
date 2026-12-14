import { AiController } from './ai';
import { computeOrganicLevelVoronoi } from './geometry';
import {
  getPlayerProduceSpeed,
  getPlayerStartUnits,
  getRegionalAiRegenRate,
} from './storage';
import {
  ENEMY_FACTIONS,
  type EnemyFaction,
  type Faction,
  type FactionBalance,
  type GameState,
  type Island,
  type LevelConfig,
  type SimEvent,
  type TroopStream,
  type TroopUnit,
  type UpgradeState,
} from './types';

const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05;
export const UNIT_SPEED = 0.12;
const HARBOR_SPEED_MULT = 1.3;
const FORTRESS_TOUGHNESS = 1.35;
const CITADEL_REGEN_MULT = 1.25;
const ROW_SPAWN_INTERVAL = 0.18;
const PHALANX_SPACING = 0.015;
const COLLISION_RADIUS = 0.025;

const DEFAULT_UPGRADES: UpgradeState = {
  startUnitsLvl: 1,
  produceSpeedLvl: 1,
  coinBonusLvl: 1,
};

/**
 * Pure simulation engine decoupled from DOM, Canvas, and audio layers.
 */
export class Simulation {
  public level: LevelConfig;
  public upgrades: UpgradeState = { ...DEFAULT_UPGRADES };
  public islands: Island[] = [];
  public streams: TroopStream[] = [];
  public units: TroopUnit[] = [];
  public gameState: GameState = 'playing';
  public worldTourTier = 1;
  public appliedMercyGraceSeconds = 0;
  public elapsedTime = 0;
  public hasPlayerDispatched = false;
  public clashCount = 0;
  public aiMoveCount = 0;

  private readonly ai = new AiController();
  private islandById = new Map<string, Island>();
  private events: SimEvent[] = [];
  private activeEnemyFactions: Faction[] = [];
  private accumulator = 0;
  private nextStreamId = 1;
  private nextUnitId = 1;

  constructor(
    level: LevelConfig,
    upgrades: UpgradeState = DEFAULT_UPGRADES,
    worldTourTier = 1,
    extraAiGraceSeconds = 0,
  ) {
    this.level = level;
    this.reset(level, upgrades, worldTourTier, extraAiGraceSeconds);
  }

  public reset(
    level: LevelConfig = this.level,
    upgrades: UpgradeState = this.upgrades,
    worldTourTier = this.worldTourTier,
    extraAiGraceSeconds = 0,
  ): void {
    this.level = level;
    this.upgrades = { ...upgrades };
    this.worldTourTier = Math.max(1, Math.floor(worldTourTier));
    this.appliedMercyGraceSeconds = Math.max(0, extraAiGraceSeconds);

    const voronoiMap = computeOrganicLevelVoronoi(level);
    const playerStartUnits = getPlayerStartUnits(this.upgrades.startUnitsLvl);

    this.islands = level.islands.map((cfg) => ({
      ...cfg,
      troops: cfg.faction === 'player' ? playerStartUnits : cfg.initialTroops,
      previousFaction: cfg.faction,
      polygon: voronoiMap.get(cfg.id) ?? [],
      regenProgress: 0,
      defenseBuffer: 0,
      captureAnim: 0,
      captureRipple: 0,
      hitAnim: 0,
      sendAnim: 0,
    }));

    this.islandById.clear();
    for (const island of this.islands) {
      this.islandById.set(island.id, island);
    }

    const presentEnemies = new Set<Faction>();
    for (const cfg of level.aiFactions) {
      presentEnemies.add(cfg.faction);
    }
    for (const island of this.islands) {
      if (island.faction !== 'player' && island.faction !== 'neutral') {
        presentEnemies.add(island.faction);
      }
    }
    this.activeEnemyFactions = ENEMY_FACTIONS.filter((f) => presentEnemies.has(f));

    this.ai.reset(level.aiFactions, this.appliedMercyGraceSeconds);
    this.streams = [];
    this.units = [];
    this.events = [];
    this.gameState = 'playing';
    this.elapsedTime = 0;
    this.hasPlayerDispatched = false;
    this.clashCount = 0;
    this.aiMoveCount = 0;
    this.accumulator = 0;
    this.nextStreamId = 1;
    this.nextUnitId = 1;
  }

  public getIsland(id: string): Island | undefined {
    return this.islandById.get(id);
  }

  public getAiInitialDelay(faction: EnemyFaction): number | undefined {
    return this.ai.getRemainingDelay(faction);
  }

  public getEffectiveRegenRates(): { player: number; ai: number } {
    return {
      player: getPlayerProduceSpeed(this.upgrades.produceSpeedLvl),
      ai: getRegionalAiRegenRate(this.level.regionId, this.worldTourTier),
    };
  }

  public step(rawDt: number): void {
    if (this.gameState !== 'playing') {
      return;
    }

    const clampedDt = Math.min(Math.max(rawDt, 0), MAX_FRAME_DT);
    this.accumulator += clampedDt;

    while (this.accumulator >= FIXED_DT) {
      this.fixedUpdate(FIXED_DT);
      this.accumulator -= FIXED_DT;
      if (this.gameState !== 'playing') {
        this.accumulator = 0;
        break;
      }
    }
  }

  public dispatchTroops(sourceIds: string[], targetId: string, faction: Faction): boolean {
    if (this.gameState !== 'playing') {
      return false;
    }

    const target = this.islandById.get(targetId);
    if (!target) {
      return false;
    }

    const seen = new Set<string>();
    let launched = false;

    for (const sourceId of sourceIds) {
      if (sourceId === targetId || seen.has(sourceId)) {
        continue;
      }
      seen.add(sourceId);

      const source = this.islandById.get(sourceId);
      if (!source || source.faction !== faction || source.troops < 1) {
        continue;
      }

      // Replace any active outgoing stream from this source to prevent double-drain
      for (let i = this.streams.length - 1; i >= 0; i--) {
        if (this.streams[i].sourceId === source.id) {
          this.streams.splice(i, 1);
        }
      }

      const sendCount = source.troops;
      source.sendAnim = 1;

      const isFast = source.type === 'harbor';

      this.streams.push({
        id: this.nextStreamId++,
        faction,
        sourceId: source.id,
        targetId: target.id,
        sourceNx: source.nx,
        sourceNy: source.ny,
        isFast,
        remainingToSpawn: sendCount,
        spawnTimer: 0,
        spawnInterval: ROW_SPAWN_INTERVAL,
        rowsSpawned: 0,
      });

      this.events.push({
        type: 'launch',
        faction,
        count: sendCount,
        sourceId: source.id,
      });

      launched = true;
    }

    if (launched && faction === 'player') {
      this.hasPlayerDispatched = true;
    }

    return launched;
  }

  public consumeEvents(): SimEvent[] {
    if (this.events.length === 0) {
      return [];
    }
    const batch = this.events;
    this.events = [];
    return batch;
  }

  public getBalance(): FactionBalance {
    const islands: Record<Faction, number> = {
      player: 0,
      red: 0,
      green: 0,
      purple: 0,
      neutral: 0,
    };
    const troops: Record<Faction, number> = {
      player: 0,
      red: 0,
      green: 0,
      purple: 0,
      neutral: 0,
    };

    for (const island of this.islands) {
      islands[island.faction] += 1;
      troops[island.faction] += island.troops;
    }

    for (const unit of this.units) {
      troops[unit.faction] += 1;
    }

    return {
      islands,
      troops,
      activeFactions: ['player', 'neutral', ...this.activeEnemyFactions],
    };
  }

  private fixedUpdate(dt: number): void {
    this.elapsedTime += dt;

    this.updateIslands(dt);
    this.updateStreams(dt);
    this.updateUnits(dt);
    this.resolveMidLaneCollisions();

    const activeSourceIds = new Set<string>();
    for (const stream of this.streams) {
      activeSourceIds.add(stream.sourceId);
    }

    const earlyGameWindow = this.level.regionId === 1 ? 35 : 22;
    this.ai.update(
      dt,
      this.elapsedTime,
      earlyGameWindow,
      this.islands,
      activeSourceIds,
      (srcIds, tgtId, fac) => {
        const ok = this.dispatchTroops(srcIds, tgtId, fac);
        if (ok) {
          this.aiMoveCount += 1;
        }
        return ok;
      },
    );

    this.evaluateOutcome();
  }

  private updateIslands(dt: number): void {
    const drainingIds = new Set<string>();
    for (const stream of this.streams) {
      drainingIds.add(stream.sourceId);
    }

    const playerRate = getPlayerProduceSpeed(this.upgrades.produceSpeedLvl);
    const aiRate = getRegionalAiRegenRate(this.level.regionId, this.worldTourTier);

    for (const island of this.islands) {
      if (island.captureAnim > 0) {
        island.captureAnim = Math.max(0, island.captureAnim - dt * 2.4);
      }
      if (island.captureRipple > 0) {
        island.captureRipple = Math.max(0, island.captureRipple - dt);
      }
      if (island.hitAnim > 0) {
        island.hitAnim = Math.max(0, island.hitAnim - dt * 4.5);
      }
      if (island.sendAnim > 0) {
        island.sendAnim = Math.max(0, island.sendAnim - dt * 4.0);
      }

      if (
        island.faction === 'neutral' ||
        island.troops >= island.maxTroops ||
        drainingIds.has(island.id)
      ) {
        if (island.faction === 'neutral' || island.troops >= island.maxTroops) {
          island.regenProgress = 0;
        }
        continue;
      }

      const baseRate = island.faction === 'player' ? playerRate : aiRate;
      const regenMult = island.type === 'citadel' ? CITADEL_REGEN_MULT : 1;
      island.regenProgress += baseRate * regenMult * dt;

      while (island.regenProgress >= 1 && island.troops < island.maxTroops) {
        island.troops += 1;
        island.regenProgress -= 1;
      }
      if (island.troops >= island.maxTroops) {
        island.regenProgress = 0;
      }
    }
  }

  private updateStreams(dt: number): void {
    for (let i = this.streams.length - 1; i >= 0; i--) {
      const stream = this.streams[i];
      const source = this.islandById.get(stream.sourceId);
      const target = this.islandById.get(stream.targetId);

      if (
        !source ||
        !target ||
        source.faction !== stream.faction ||
        source.troops <= 0 ||
        stream.remainingToSpawn <= 0
      ) {
        this.streams.splice(i, 1);
        continue;
      }

      stream.spawnTimer -= dt;
      while (stream.spawnTimer <= 0 && stream.remainingToSpawn > 0 && source.troops > 0) {
        const rowSize = Math.min(3, stream.remainingToSpawn, source.troops);
        source.troops -= rowSize;
        stream.remainingToSpawn -= rowSize;
        this.spawnPhalanxRow(stream, target, rowSize);
        stream.rowsSpawned += 1;
        stream.spawnTimer += stream.spawnInterval;
      }

      if (stream.remainingToSpawn <= 0 || source.troops <= 0) {
        this.streams.splice(i, 1);
      }
    }
  }

  private spawnPhalanxRow(stream: TroopStream, target: Island, rowSize: number): void {
    const dx = target.nx - stream.sourceNx;
    const dy = target.ny - stream.sourceNy;
    const angle = Math.atan2(dy, dx);
    const speed = stream.isFast ? UNIT_SPEED * HARBOR_SPEED_MULT : UNIT_SPEED;

    const offsets =
      rowSize === 3
        ? [-PHALANX_SPACING, 0, PHALANX_SPACING]
        : rowSize === 2
          ? [-PHALANX_SPACING * 0.55, PHALANX_SPACING * 0.55]
          : [0];

    for (const lateralOffset of offsets) {
      const uid = this.nextUnitId++;
      const h1 = Math.sin(uid * 12.9898 + 78.233) * 43758.5453;
      const h2 = Math.sin(uid * 93.989 + 19.173) * 43758.5453;
      const jitterX = ((h1 - Math.floor(h1)) - 0.5) * 0.008;
      const jitterY = ((h2 - Math.floor(h2)) - 0.5) * 0.008;

      this.units.push({
        id: uid,
        faction: stream.faction,
        sourceId: stream.sourceId,
        targetId: stream.targetId,
        startNx: stream.sourceNx,
        startNy: stream.sourceNy,
        targetNx: target.nx,
        targetNy: target.ny,
        progress: 0,
        speed,
        isFast: stream.isFast,
        nx: stream.sourceNx,
        ny: stream.sourceNy,
        angle,
        lateralOffset,
        jitterX,
        jitterY,
        bobPhase: uid * 1.37,
      });
    }
  }

  private updateUnits(dt: number): void {
    for (let i = this.units.length - 1; i >= 0; i--) {
      const unit = this.units[i];
      const dx = unit.targetNx - unit.startNx;
      const dy = unit.targetNy - unit.startNy;
      const dist = Math.max(0.001, Math.hypot(dx, dy));

      unit.progress += (unit.speed / dist) * dt;
      if (unit.progress >= 1) {
        this.resolveUnitArrival(unit);
        this.units.splice(i, 1);
        continue;
      }

      const t = unit.progress;
      const invLen = 1 / dist;
      const perpX = -dy * invLen;
      const perpY = dx * invLen;
      const spread = Math.min(1, t / 0.08, (1 - t) / 0.08);

      const prevNx = unit.nx;
      const prevNy = unit.ny;
      unit.nx = unit.startNx + dx * t + (perpX * unit.lateralOffset + unit.jitterX) * spread;
      unit.ny = unit.startNy + dy * t + (perpY * unit.lateralOffset + unit.jitterY) * spread;

      const stepDx = unit.nx - prevNx;
      const stepDy = unit.ny - prevNy;
      if (stepDx * stepDx + stepDy * stepDy > 1e-10) {
        unit.angle = Math.atan2(stepDy, stepDx);
      }
    }
  }

  private resolveMidLaneCollisions(): void {
    const count = this.units.length;
    if (count < 2) {
      return;
    }

    const dead = new Uint8Array(count);
    const radiusSq = COLLISION_RADIUS * COLLISION_RADIUS;

    for (let i = 0; i < count; i++) {
      if (dead[i]) {
        continue;
      }
      const a = this.units[i];
      for (let j = i + 1; j < count; j++) {
        if (dead[j]) {
          continue;
        }
        const b = this.units[j];
        if (a.faction === b.faction) {
          continue;
        }
        const dx = a.nx - b.nx;
        const dy = a.ny - b.ny;
        if (dx * dx + dy * dy <= radiusSq) {
          dead[i] = 1;
          dead[j] = 1;
          this.clashCount += 1;
          this.events.push({
            type: 'clash',
            nx: (a.nx + b.nx) * 0.5,
            ny: (a.ny + b.ny) * 0.5,
            factionA: a.faction,
            factionB: b.faction,
          });
          break;
        }
      }
    }

    if (this.clashCount === 0) {
      return;
    }

    let writeIdx = 0;
    for (let i = 0; i < count; i++) {
      if (!dead[i]) {
        this.units[writeIdx++] = this.units[i];
      }
    }
    this.units.length = writeIdx;
  }

  private resolveUnitArrival(unit: TroopUnit): void {
    const target = this.islandById.get(unit.targetId);
    if (!target) {
      return;
    }

    if (target.faction === unit.faction) {
      target.troops += 1;
      target.hitAnim = Math.max(target.hitAnim, 0.45);
      this.events.push({
        type: 'impact',
        faction: unit.faction,
        targetId: target.id,
        nx: target.nx,
        ny: target.ny,
        hostile: false,
      });
      return;
    }

    this.events.push({
      type: 'impact',
      faction: unit.faction,
      targetId: target.id,
      nx: target.nx,
      ny: target.ny,
      hostile: true,
    });
    target.hitAnim = 1.0;

    let damage = 1;
    if (target.type === 'fortress' && target.troops > 0) {
      target.defenseBuffer += 1 / FORTRESS_TOUGHNESS;
      damage = Math.floor(target.defenseBuffer);
      target.defenseBuffer -= damage;
    }

    if (damage > 0) {
      target.troops -= damage;
    }

    if (target.troops < 0) {
      const previousFaction = target.faction;
      target.previousFaction = previousFaction;
      target.faction = unit.faction;
      target.troops = Math.abs(target.troops);
      target.regenProgress = 0;
      target.defenseBuffer = 0;
      target.captureAnim = 1.0;
      target.captureRipple = unit.faction === 'player' ? 0.25 : 0;

      // Cancel any outgoing stream belonging to the defeated owner
      for (let i = this.streams.length - 1; i >= 0; i--) {
        if (
          this.streams[i].sourceId === target.id &&
          this.streams[i].faction === previousFaction
        ) {
          this.streams.splice(i, 1);
        }
      }

      this.events.push({
        type: 'capture',
        islandId: target.id,
        nx: target.nx,
        ny: target.ny,
        radius: target.radius,
        newFaction: target.faction,
        previousFaction,
      });
    }
  }

  private evaluateOutcome(): void {
    let playerIslands = 0;
    let enemyIslands = 0;

    for (const island of this.islands) {
      if (island.faction === 'player') {
        playerIslands += 1;
      } else if (island.faction !== 'neutral') {
        enemyIslands += 1;
      }
    }

    let playerUnits = 0;
    let enemyUnits = 0;

    for (const unit of this.units) {
      if (unit.faction === 'player') {
        playerUnits += 1;
      } else if (unit.faction !== 'neutral') {
        enemyUnits += 1;
      }
    }

    if (enemyIslands === 0 && enemyUnits === 0) {
      this.gameState = 'victory';
      this.events.push({ type: 'gameOver', outcome: 'victory' });
    } else if (playerIslands === 0 && playerUnits === 0) {
      this.gameState = 'defeat';
      this.events.push({ type: 'gameOver', outcome: 'defeat' });
    }
  }
}
