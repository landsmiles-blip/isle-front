import './style.css';
import { SoundEngine } from './audio/soundEngine';
import { getLevelByNumber, getRegionContinent, TOTAL_LEVELS } from './game/levels';
import { Simulation, UNIT_SPEED } from './game/simulation';
import {
  getDefeatCoins,
  getNextLockedSkin,
  getScaledWarChestCoins,
  getUpgradeCost,
  getVictoryCoins,
  loadProgress,
  sanitizeLoadedProgress,
  saveProgress,
  STORAGE_KEY,
  type SavedProgress,
} from './game/storage';
import type { LevelConfig, PinSkinId, UpgradeState } from './game/types';
import { PointerController } from './input/pointerController';
import { BridgeAdapter } from './platform/bridgeAdapter';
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

async function boot(): Promise<void> {
  const canvasEl = document.getElementById('game-canvas');
  const hudRootEl = document.getElementById('hud-root');

  if (!(canvasEl instanceof HTMLCanvasElement) || !hudRootEl) {
    throw new Error('Required DOM containers (#game-canvas, #hud-root) not found');
  }

  const progress = loadProgress(TOTAL_LEVELS);
  const queryLevel = parseQueryLevel();
  const bridge = new BridgeAdapter();

  let sound = new SoundEngine(progress.muted);
  let hud: HudController | null = null;
  let platformPaused = false;
  let lastTimestamp = performance.now();
  let simulation: Simulation | null = null;

  await bridge.initialize({
    onAudioStateChange: (enabled: boolean) => {
      sound.setPlatformMuted(!enabled);
      hud?.syncMuteButton(sound.isMuted());
    },
    onPauseStateChange: (paused: boolean) => {
      platformPaused = paused;
      sound.setSuspended(paused);
      if (paused) {
        bridge.sendGameplayStopped();
      } else {
        lastTimestamp = performance.now();
        if (hud?.getOverlayMode() === 'playing' && simulation?.gameState === 'playing') {
          bridge.sendGameplayStarted();
        }
      }
    },
  });

  const cloudRaw = await bridge.loadCloudStorage(STORAGE_KEY);
  if (cloudRaw) {
    const cloudProgress = sanitizeLoadedProgress(cloudRaw, TOTAL_LEVELS);
    if (progress.coins === 0 && progress.highestUnlocked === 1 && progress.giftProgress === 0) {
      Object.assign(progress, cloudProgress);
    } else {
      progress.highestUnlocked = Math.max(progress.highestUnlocked, cloudProgress.highestUnlocked);
      progress.coins = Math.max(progress.coins, cloudProgress.coins);
    }
    saveProgress(progress);
  }

  sound = new SoundEngine(progress.muted);
  sound.setPlatformMuted(!bridge.isAudioEnabled());
  platformPaused = bridge.isPaused();
  sound.setSuspended(platformPaused);

  const getMercyGraceSeconds = (levelId: number): number =>
    progress.lastLossLevelId === levelId && progress.consecutiveLossesOnLevel >= 2 ? 2.0 : 0;

  let activeLevelNum = queryLevel ?? progress.currentLevel;
  const initialLevel = getLevelByNumber(activeLevelNum);
  const sim = new Simulation(
    initialLevel,
    toUpgradeState(progress),
    progress.worldTourTier,
    getMercyGraceSeconds(initialLevel.id),
  );
  simulation = sim;

  const renderer = new CanvasRenderer(canvasEl);
  renderer.setSelectedSkin(progress.selectedSkin);

  const persistProgress = (): void => {
    saveProgress(progress);
    void bridge.saveCloudStorage(STORAGE_KEY, progress);
  };

  const unlockAudio = (): void => {
    sound.unlock();
  };
  window.addEventListener('pointerdown', unlockAudio, { passive: true });
  window.addEventListener('click', unlockAudio, { passive: true });

  let outcomeRecordedForLevel = false;
  let completedLevelConfig = initialLevel;

  const pointer = new PointerController({
    canvas: canvasEl,
    getViewport: () => renderer.getViewport(),
    getIslands: () => sim.islands,
    getLandmasses: () => sim.level.landmasses,
    isPlaying: () =>
      !platformPaused && sim.gameState === 'playing' && hud?.getOverlayMode() === 'playing',
    onDispatch: (sourceIds, targetId) => {
      sim.dispatchTroops(sourceIds, targetId, 'player');
    },
  });

  const startLevel = (
    levelNum: number,
    persistCurrent: boolean,
    transition: 'settle' | 'flyZoom' | 'pan' = 'settle',
    prevLevel?: LevelConfig,
  ): void => {
    activeLevelNum = levelNum;
    const cfg = getLevelByNumber(levelNum);
    if (persistCurrent) {
      progress.currentLevel = levelNum;
      progress.highestUnlocked = Math.max(progress.highestUnlocked, levelNum);
      persistProgress();
    }

    outcomeRecordedForLevel = false;
    sim.reset(cfg, toUpgradeState(progress), progress.worldTourTier, getMercyGraceSeconds(cfg.id));
    pointer.reset();
    renderer.clearEffects();
    if (transition === 'flyZoom') {
      renderer.triggerHubFlyZoom(cfg);
    } else if (transition === 'pan' && prevLevel) {
      renderer.triggerInterSlicePan(prevLevel, cfg);
    } else {
      renderer.triggerIntroSettle();
    }
    renderer.setSelectedSkin(progress.selectedSkin);
    hud?.setLevel(cfg, transition === 'flyZoom');
    hud?.update(sim.getBalance());
    bridge.sendLevelStarted(cfg.id);
    if (!platformPaused) {
      bridge.sendGameplayStarted();
    }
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
    persistProgress();
    sound.playUpgrade();
    return true;
  };

  hud = new HudController({
    root: hudRootEl,
    totalLevels: TOTAL_LEVELS,
    initialMuted: sound.isMuted(),
    onRestart: () => {
      startLevel(activeLevelNum, false, 'settle');
    },
    onToggleMute: () => {
      const effectiveMuted = sound.toggleMute();
      progress.muted = sound.isUserMuted();
      persistProgress();
      return effectiveMuted;
    },
    onOpenHub: () => {
      pointer.reset();
      bridge.sendGameplayStopped();
      hud?.showHub(getLevelByNumber(activeLevelNum), progress);
    },
    onTapPlay: () => {
      startLevel(activeLevelNum, true, 'flyZoom');
    },
    onContinueFromGift: () => {
      const nextNum = completedLevelConfig.id >= TOTAL_LEVELS ? 1 : completedLevelConfig.id + 1;
      const nextCfg = getLevelByNumber(nextNum);
      if (completedLevelConfig.opensHubAfterWin) {
        activeLevelNum = nextNum;
        progress.currentLevel = nextNum;
        persistProgress();
        sim.reset(
          nextCfg,
          toUpgradeState(progress),
          progress.worldTourTier,
          getMercyGraceSeconds(nextNum),
        );
        renderer.clearEffects();
        hud?.update(sim.getBalance());
        hud?.showHub(nextCfg, progress);
      } else if (nextCfg.regionId === completedLevelConfig.regionId) {
        startLevel(nextNum, true, 'pan', completedLevelConfig);
      } else {
        startLevel(nextNum, true, 'settle');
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
        bonusCoins = getScaledWarChestCoins(progress);
        progress.coins += bonusCoins;
      }
      progress.giftProgress = 0;
      persistProgress();
      sound.playGiftClaim();
      return { unlockedSkin: nextSkin, bonusCoins };
    },
    onBuyUpgrade: handleBuyUpgrade,
    onSelectSkin: (skin: PinSkinId) => {
      progress.selectedSkin = skin;
      renderer.setSelectedSkin(skin);
      persistProgress();
    },
    onCoinTick: (step: number) => {
      sound.playCoinTick(step);
    },
  });

  hud.setLevel(initialLevel);
  hud.update(sim.getBalance());
  bridge.sendLevelStarted(initialLevel.id);
  if (!platformPaused) {
    bridge.sendGameplayStarted();
  }

  window.addEventListener('resize', () => {
    renderer.resize();
  });

  // Lightweight read-only debug accessor for automated QA checks
  (window as unknown as Record<string, unknown>).__ISLEFRONT__ = {
    getState: () => ({
      overlayMode: hud?.getOverlayMode() ?? 'playing',
      gameState: sim.gameState,
      levelId: sim.level.id,
      elapsedTime: sim.elapsedTime,
      clashCount: sim.clashCount,
      aiMoveCount: sim.aiMoveCount,
      hasPlayerDispatched: sim.hasPlayerDispatched,
      islands: sim.islands.map((i) => ({
        id: i.id,
        faction: i.faction,
        troops: i.troops,
        nx: i.nx,
        ny: i.ny,
        type: i.type,
        landmassIndex: i.landmassIndex,
      })),
      units: sim.units.length,
      streams: sim.streams.length,
      unitSpeed: UNIT_SPEED,
      provinceCount: sim.islands.length,
      hubFullscreen: hud?.getOverlayMode() === 'hub',
      platformPaused,
      soundMuted: sound.isMuted(),
      warChestCoins: getScaledWarChestCoins(progress),
      worldTourTier: progress.worldTourTier,
      consecutiveLossesOnLevel: progress.consecutiveLossesOnLevel,
      appliedMercyGraceSeconds: sim.appliedMercyGraceSeconds,
      aiInitialDelayRed: sim.getAiInitialDelay('red'),
      flyZoom: renderer.getFlyZoomState(),
      cameraPan: renderer.getCameraPanState(),
      bridge: bridge.getDebugState(),
      regenRates: sim.getEffectiveRegenRates(),
      macroSlices: getRegionContinent(sim.level.regionId).slices.map((s) => ({
        levelId: s.levelId,
        state:
          s.levelId < sim.level.id
            ? 'conquered'
            : s.levelId === sim.level.id
              ? 'active'
              : 'upcoming',
      })),
      onboardingVisible:
        sim.level.id === 1 &&
        !sim.hasPlayerDispatched &&
        !pointer.getDragState().active &&
        sim.gameState === 'playing' &&
        !renderer.getCameraPanState().active,
      progress: { ...progress },
    }),
    getViewport: () => renderer.getViewport(),
    sim,
    bridge,
  };

  lastTimestamp = performance.now();

  const frame = (now: number): void => {
    const dt = (now - lastTimestamp) / 1000;
    lastTimestamp = now;

    if (!platformPaused && hud?.getOverlayMode() === 'playing') {
      sim.step(dt);
      const events = sim.consumeEvents();
      if (events.length > 0) {
        renderer.processEvents(events);
        sound.handleEvents(events);
      }

      if (sim.gameState !== 'playing' && !outcomeRecordedForLevel) {
        outcomeRecordedForLevel = true;
        completedLevelConfig = sim.level;
        bridge.sendGameplayStopped();

        if (sim.gameState === 'victory') {
          bridge.sendLevelCompleted(sim.level.id);
          progress.winStreak += 1;
          progress.consecutiveLossesOnLevel = 0;
          progress.lastLossLevelId = 0;
          const reward = getVictoryCoins(
            sim.level.id,
            progress.coinBonusLvl,
            progress.winStreak,
          );
          progress.coins += reward;
          progress.giftProgress = Math.min(4, progress.giftProgress + 1);
          if (sim.level.id >= TOTAL_LEVELS) {
            progress.worldTourTier += 1;
            progress.highestUnlocked = TOTAL_LEVELS;
            progress.currentLevel = 1;
          } else {
            const unlockedNext = Math.min(TOTAL_LEVELS, sim.level.id + 1);
            progress.highestUnlocked = Math.max(progress.highestUnlocked, unlockedNext);
            progress.currentLevel = unlockedNext;
          }
          persistProgress();
          hud?.showOutcome('victory', reward, sim.level, progress);
        } else {
          bridge.sendLevelFailed(sim.level.id);
          progress.winStreak = 0;
          if (progress.lastLossLevelId === sim.level.id) {
            progress.consecutiveLossesOnLevel += 1;
          } else {
            progress.lastLossLevelId = sim.level.id;
            progress.consecutiveLossesOnLevel = 1;
          }
          const consolation = getDefeatCoins(sim.level.id, progress.coinBonusLvl);
          progress.coins += consolation;
          persistProgress();
          hud?.showOutcome('defeat', consolation, sim.level, progress);
        }
      }
    }

    if (hud?.getOverlayMode() === 'hub') {
      renderer.renderContinentHub(getLevelByNumber(activeLevelNum), platformPaused ? 0 : dt);
    } else {
      renderer.render(sim, pointer.getDragState(), platformPaused ? 0 : dt);
    }
    hud?.update(sim.getBalance());
    bridge.sendGameReady();

    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

void boot();
