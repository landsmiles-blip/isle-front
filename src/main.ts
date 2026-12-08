import './style.css';
import { SoundEngine } from './audio/soundEngine';
import { getLevelByNumber, getRegionContinent, TOTAL_LEVELS } from './game/levels';
import { Simulation, UNIT_SPEED } from './game/simulation';
import {
  getDefeatCoins,
  getNextLockedSkin,
  getUpgradeCost,
  getVictoryCoins,
  loadProgress,
  saveProgress,
  type SavedProgress,
} from './game/storage';
import type { PinSkinId, UpgradeState } from './game/types';
import { PointerController } from './input/pointerController';
import { CanvasRenderer } from './render/canvasRenderer';
import { HudController, type UpgradeKind } from './ui/hud';

function parseQueryLevel(): number | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('level');
    if (!raw) {
      return null;
    }
    const num = Number(raw);
    if (!Number.isInteger(num) || num < 1 || num > TOTAL_LEVELS) {
      return null;
    }
    return num;
  } catch {
    return null;
  }
}

function toUpgradeState(progress: SavedProgress): UpgradeState {
  return {
    startUnitsLvl: progress.startUnitsLvl,
    produceSpeedLvl: progress.produceSpeedLvl,
    coinBonusLvl: progress.coinBonusLvl,
  };
}

function boot(): void {
  const canvasEl = document.getElementById('game-canvas');
  const hudRootEl = document.getElementById('hud-root');

  if (!(canvasEl instanceof HTMLCanvasElement) || !hudRootEl) {
    throw new Error('Required DOM containers (#game-canvas, #hud-root) not found');
  }

  const progress = loadProgress(TOTAL_LEVELS);
  const queryLevel = parseQueryLevel();
  let activeLevelNum = queryLevel ?? progress.currentLevel;

  const sound = new SoundEngine(progress.muted);
  const initialLevel = getLevelByNumber(activeLevelNum);
  const simulation = new Simulation(initialLevel, toUpgradeState(progress));
  const renderer = new CanvasRenderer(canvasEl);
  renderer.setSelectedSkin(progress.selectedSkin);

  const unlockAudio = (): void => {
    sound.unlock();
  };
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('click', unlockAudio, { passive: true });

  let hud: HudController;
  let outcomeRecordedForLevel = false;
  let completedLevelConfig = initialLevel;

  const pointer = new PointerController({
    canvas: canvasEl,
    getViewport: () => renderer.getViewport(),
    getIslands: () => simulation.islands,
    getLandmasses: () => simulation.level.landmasses,
    isPlaying: () => simulation.gameState === 'playing' && hud.getOverlayMode() === 'playing',
    onDispatch: (sourceIds, targetId) => {
      simulation.dispatchTroops(sourceIds, targetId, 'player');
    },
  });

  const startLevel = (levelNum: number, persistCurrent: boolean): void => {
    activeLevelNum = levelNum;
    const cfg = getLevelByNumber(levelNum);
    if (persistCurrent) {
      progress.currentLevel = levelNum;
      progress.highestUnlocked = Math.max(progress.highestUnlocked, levelNum);
      saveProgress(progress);
    }

    outcomeRecordedForLevel = false;
    simulation.reset(cfg, toUpgradeState(progress));
    pointer.reset();
    renderer.clearEffects();
    renderer.triggerIntroSettle();
    renderer.setSelectedSkin(progress.selectedSkin);
    hud.setLevel(cfg);
    hud.update(simulation.getBalance());
  };

  const handleBuyUpgrade = (kind: UpgradeKind): boolean => {
    const currentLvl =
      kind === 'start'
        ? progress.startUnitsLvl
        : kind === 'speed'
          ? progress.produceSpeedLvl
          : progress.coinBonusLvl;
    const cost = getUpgradeCost(currentLvl);
    if (progress.coins < cost) {
      return false;
    }

    progress.coins -= cost;
    if (kind === 'start') {
      progress.startUnitsLvl += 1;
    } else if (kind === 'speed') {
      progress.produceSpeedLvl += 1;
    } else {
      progress.coinBonusLvl += 1;
    }
    saveProgress(progress);
    sound.playUpgrade();
    return true;
  };

  hud = new HudController({
    root: hudRootEl,
    totalLevels: TOTAL_LEVELS,
    initialMuted: progress.muted,
    onRestart: () => {
      startLevel(activeLevelNum, false);
    },
    onToggleMute: () => {
      const muted = sound.toggleMute();
      progress.muted = muted;
      saveProgress(progress);
      return muted;
    },
    onOpenHub: () => {
      pointer.reset();
      hud.showHub(getLevelByNumber(activeLevelNum), progress);
    },
    onTapPlay: () => {
      startLevel(activeLevelNum, true);
    },
    onContinueFromGift: () => {
      const nextNum = completedLevelConfig.id >= TOTAL_LEVELS ? 1 : completedLevelConfig.id + 1;
      if (completedLevelConfig.opensHubAfterWin) {
        activeLevelNum = nextNum;
        progress.currentLevel = nextNum;
        saveProgress(progress);
        const nextCfg = getLevelByNumber(nextNum);
        simulation.reset(nextCfg, toUpgradeState(progress));
        renderer.clearEffects();
        hud.update(simulation.getBalance());
        hud.showHub(nextCfg, progress);
      } else {
        startLevel(nextNum, true);
      }
    },
    onClaimGift: () => {
      const nextSkin = getNextLockedSkin(progress.unlockedSkins);
      let bonusCoins = 0;
      if (nextSkin) {
        progress.unlockedSkins.push(nextSkin);
        progress.selectedSkin = nextSkin;
        renderer.setSelectedSkin(nextSkin);
      } else {
        bonusCoins = 300;
        progress.coins += bonusCoins;
      }
      progress.giftProgress = 0;
      saveProgress(progress);
      sound.playGiftClaim();
      return { unlockedSkin: nextSkin, bonusCoins };
    },
    onBuyUpgrade: handleBuyUpgrade,
    onSelectSkin: (skin: PinSkinId) => {
      progress.selectedSkin = skin;
      renderer.setSelectedSkin(skin);
      saveProgress(progress);
    },
    onCoinTick: (step: number) => {
      sound.playCoinTick(step);
    },
  });

  hud.setLevel(initialLevel);
  hud.update(simulation.getBalance());

  window.addEventListener('resize', () => {
    renderer.resize();
  });

  // Lightweight read-only debug accessor for automated QA checks
  (window as unknown as Record<string, unknown>).__ISLEFRONT__ = {
    getState: () => ({
      overlayMode: hud.getOverlayMode(),
      gameState: simulation.gameState,
      levelId: simulation.level.id,
      elapsedTime: simulation.elapsedTime,
      clashCount: simulation.clashCount,
      aiMoveCount: simulation.aiMoveCount,
      hasPlayerDispatched: simulation.hasPlayerDispatched,
      islands: simulation.islands.map((i) => ({
        id: i.id,
        faction: i.faction,
        troops: i.troops,
        nx: i.nx,
        ny: i.ny,
        type: i.type,
      })),
      units: simulation.units.length,
      streams: simulation.streams.length,
      unitSpeed: UNIT_SPEED,
      provinceCount: simulation.islands.length,
      hubFullscreen: hud.getOverlayMode() === 'hub',
      regenRates: simulation.getEffectiveRegenRates(),
      macroSlices: getRegionContinent(simulation.level.regionId).slices.map((s) => ({
        levelId: s.levelId,
        state:
          s.levelId < simulation.level.id
            ? 'conquered'
            : s.levelId === simulation.level.id
              ? 'active'
              : 'upcoming',
      })),
      onboardingVisible:
        simulation.level.id === 1 &&
        !simulation.hasPlayerDispatched &&
        !pointer.getDragState().active &&
        simulation.gameState === 'playing',
      progress: { ...progress },
    }),
    getViewport: () => renderer.getViewport(),
    sim: simulation,
  };

  let lastTimestamp = performance.now();

  const frame = (now: number): void => {
    const dt = (now - lastTimestamp) / 1000;
    lastTimestamp = now;

    if (hud.getOverlayMode() === 'playing') {
      simulation.step(dt);
      const events = simulation.consumeEvents();
      if (events.length > 0) {
        renderer.processEvents(events);
        sound.handleEvents(events);
      }

      if (simulation.gameState !== 'playing' && !outcomeRecordedForLevel) {
        outcomeRecordedForLevel = true;
        completedLevelConfig = simulation.level;

        if (simulation.gameState === 'victory') {
          progress.winStreak += 1;
          const reward = getVictoryCoins(
            simulation.level.id,
            progress.coinBonusLvl,
            progress.winStreak,
          );
          progress.coins += reward;
          progress.giftProgress = Math.min(4, progress.giftProgress + 1);
          const unlockedNext = Math.min(TOTAL_LEVELS, simulation.level.id + 1);
          progress.highestUnlocked = Math.max(progress.highestUnlocked, unlockedNext);
          progress.currentLevel = simulation.level.id >= TOTAL_LEVELS ? 1 : unlockedNext;
          saveProgress(progress);
          hud.showOutcome('victory', reward, simulation.level, progress);
        } else {
          progress.winStreak = 0;
          const consolation = getDefeatCoins(simulation.level.id, progress.coinBonusLvl);
          progress.coins += consolation;
          saveProgress(progress);
          hud.showOutcome('defeat', consolation, simulation.level, progress);
        }
      }
    }

    if (hud.getOverlayMode() === 'hub') {
      renderer.renderContinentHub(getLevelByNumber(activeLevelNum), dt);
    } else {
      renderer.render(simulation, pointer.getDragState(), dt);
    }
    hud.update(simulation.getBalance());

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

boot();
