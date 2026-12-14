import { PIN_SKIN_ORDER, type PinSkinId, type RegionId, type UpgradeState } from './types';

export const STORAGE_KEY = 'islefront_progress_v2';

export interface SavedProgress extends UpgradeState {
  currentLevel: number;
  highestUnlocked: number;
  worldTourTier: number;
  consecutiveLossesOnLevel: number;
  lastLossLevelId: number;
  coins: number;
  winStreak: number;
  giftProgress: number;
  unlockedSkins: PinSkinId[];
  selectedSkin: PinSkinId;
  muted: boolean;
}

const DEFAULT_PROGRESS: SavedProgress = {
  currentLevel: 1,
  highestUnlocked: 1,
  worldTourTier: 1,
  consecutiveLossesOnLevel: 0,
  lastLossLevelId: 0,
  coins: 0,
  winStreak: 0,
  giftProgress: 0,
  unlockedSkins: ['classic'],
  selectedSkin: 'classic',
  startUnitsLvl: 1,
  produceSpeedLvl: 1,
  coinBonusLvl: 1,
  muted: false,
};

function clampLevel(value: unknown, maxLevel: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 1;
  }
  return Math.max(1, Math.min(maxLevel, Math.floor(value)));
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function sanitizeSkins(raw: unknown): PinSkinId[] {
  const valid = new Set<PinSkinId>(['classic']);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && PIN_SKIN_ORDER.includes(item as PinSkinId)) {
        valid.add(item as PinSkinId);
      }
    }
  }
  return PIN_SKIN_ORDER.filter((skin) => valid.has(skin));
}

export function sanitizeLoadedProgress(rawObj: unknown, maxLevel: number): SavedProgress {
  if (!rawObj || typeof rawObj !== 'object') {
    return { ...DEFAULT_PROGRESS, unlockedSkins: [...DEFAULT_PROGRESS.unlockedSkins] };
  }
  const parsed = rawObj as Partial<SavedProgress>;
  const highestUnlocked = clampLevel(parsed.highestUnlocked, maxLevel);
  const currentLevel = Math.min(highestUnlocked, clampLevel(parsed.currentLevel, maxLevel));
  const unlockedSkins = sanitizeSkins(parsed.unlockedSkins);
  const selectedSkin =
    parsed.selectedSkin && unlockedSkins.includes(parsed.selectedSkin)
      ? parsed.selectedSkin
      : 'classic';

  return {
    currentLevel,
    highestUnlocked,
    worldTourTier: clampInt(parsed.worldTourTier, 1, 99, 1),
    consecutiveLossesOnLevel: clampInt(parsed.consecutiveLossesOnLevel, 0, 99, 0),
    lastLossLevelId: clampInt(parsed.lastLossLevelId, 0, 99, 0),
    coins: clampInt(parsed.coins, 0, 9999999, 0),
    winStreak: clampInt(parsed.winStreak, 0, 999, 0),
    giftProgress: clampInt(parsed.giftProgress, 0, 4, 0),
    unlockedSkins,
    selectedSkin,
    startUnitsLvl: clampInt(parsed.startUnitsLvl, 1, 99, 1),
    produceSpeedLvl: clampInt(parsed.produceSpeedLvl, 1, 99, 1),
    coinBonusLvl: clampInt(parsed.coinBonusLvl, 1, 99, 1),
    muted: Boolean(parsed.muted),
  };
}

export function loadProgress(maxLevel: number): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_PROGRESS, unlockedSkins: [...DEFAULT_PROGRESS.unlockedSkins] };
    }
    return sanitizeLoadedProgress(JSON.parse(raw) as unknown, maxLevel);
  } catch {
    return { ...DEFAULT_PROGRESS, unlockedSkins: [...DEFAULT_PROGRESS.unlockedSkins] };
  }
}

export function saveProgress(progress: SavedProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function getUpgradeCost(level: number): number {
  return 100 * Math.pow(2, Math.max(0, Math.floor(level) - 1));
}

export function getCheapestUpgradeCost(state: UpgradeState): number {
  return Math.min(
    getUpgradeCost(state.startUnitsLvl),
    getUpgradeCost(state.produceSpeedLvl),
    getUpgradeCost(state.coinBonusLvl),
  );
}

/**
 * Post-skin infinite loop reward scales dynamically with the player's current
 * upgrade curve so every 4/4 War Chest stays motivating as upgrades scale.
 */
export function getScaledWarChestCoins(state: UpgradeState): number {
  const scaled = Math.round((getCheapestUpgradeCost(state) * 1.5) / 50) * 50;
  return Math.max(300, scaled);
}

export function getPlayerStartUnits(startUnitsLvl: number): number {
  const lvl = Math.max(1, Math.floor(startUnitsLvl));
  if (lvl <= 4) {
    return 10 + (lvl - 1) * 2;
  }
  return 16 + (lvl - 4);
}

export function getRegionalAiRegenRate(regionId: RegionId, worldTourTier = 1): number {
  let base = 1.0;
  if (regionId === 2) {
    base = 1.15;
  } else if (regionId === 3) {
    base = 1.3;
  } else if (regionId === 4) {
    base = 1.35;
  }
  const tierMult = 1 + Math.max(0, Math.floor(worldTourTier) - 1) * 0.1;
  return Number((base * tierMult).toFixed(3));
}

export function getPlayerProduceSpeed(produceSpeedLvl: number): number {
  const lvl = Math.max(1, Math.floor(produceSpeedLvl));
  if (lvl <= 1) {
    return 1.0;
  }
  if (lvl <= 3) {
    return Number((1.0 + (lvl - 1) * 0.15).toFixed(2));
  }
  if (lvl <= 5) {
    return Number((1.3 + (lvl - 3) * 0.1).toFixed(2));
  }
  return Number((1.5 + (lvl - 5) * 0.08).toFixed(2));
}

export function getCoinBonusMultiplier(coinBonusLvl: number): number {
  return Number((1 + Math.max(0, Math.floor(coinBonusLvl) - 1) * 0.2).toFixed(2));
}

export function getWinStreakMultiplier(winStreak: number): number {
  if (winStreak <= 1) {
    return 1.0;
  }
  if (winStreak === 2) {
    return 1.2;
  }
  return 1.5;
}

export function getVictoryCoins(
  levelId: number,
  coinBonusLvl: number,
  winStreak = 1,
): number {
  const base = 160 + Math.max(0, levelId - 1) * 55;
  const upgradeMult = getCoinBonusMultiplier(coinBonusLvl);
  const streakMult = getWinStreakMultiplier(winStreak);
  return Math.round(base * upgradeMult * streakMult);
}

export function getDefeatCoins(levelId: number, coinBonusLvl: number): number {
  const base = 70 + Math.min(40, Math.max(0, levelId - 1) * 5);
  return Math.round(base * getCoinBonusMultiplier(coinBonusLvl));
}

export function getNextLockedSkin(unlocked: readonly PinSkinId[]): PinSkinId | null {
  for (const skin of PIN_SKIN_ORDER) {
    if (!unlocked.includes(skin)) {
      return skin;
    }
  }
  return null;
}
