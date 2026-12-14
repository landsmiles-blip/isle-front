import type { AiFactionConfig, EnemyFaction, Faction, Island } from './types';

type DispatchFn = (sourceIds: string[], targetId: string, faction: Faction) => boolean;

/**
 * Fair, deliberate multi-faction AI controller with mandatory opening grace
 * periods, 100% dispatch evaluation, and anti-dogpiling early targeting.
 */
export class AiController {
  private configs: AiFactionConfig[] = [];
  private timers = new Map<EnemyFaction, number>();

  public reset(aiFactions: AiFactionConfig[], extraGraceSeconds = 0): void {
    this.configs = aiFactions;
    this.timers.clear();
    const grace = Math.max(0, extraGraceSeconds);
    for (const cfg of aiFactions) {
      this.timers.set(cfg.faction, cfg.initialDelay + grace);
    }
  }

  public getRemainingDelay(faction: EnemyFaction): number | undefined {
    return this.timers.get(faction);
  }

  public update(
    dt: number,
    elapsedTime: number,
    earlyGameSeconds: number,
    islands: readonly Island[],
    activeSourceIds: ReadonlySet<string>,
    dispatch: DispatchFn,
  ): void {
    for (const cfg of this.configs) {
      const currentTimer = (this.timers.get(cfg.faction) ?? cfg.initialDelay) - dt;
      if (currentTimer > 0) {
        this.timers.set(cfg.faction, currentTimer);
        continue;
      }

      const span = Math.max(0.1, cfg.intervalMax - cfg.intervalMin);
      this.timers.set(cfg.faction, cfg.intervalMin + Math.random() * span);
      this.evaluateFactionMove(
        cfg,
        elapsedTime,
        earlyGameSeconds,
        islands,
        activeSourceIds,
        dispatch,
      );
    }
  }

  private evaluateFactionMove(
    cfg: AiFactionConfig,
    elapsedTime: number,
    earlyGameSeconds: number,
    islands: readonly Island[],
    activeSourceIds: ReadonlySet<string>,
    dispatch: DispatchFn,
  ): void {
    const ownedReady = islands.filter(
      (isl) =>
        isl.faction === cfg.faction &&
        !activeSourceIds.has(isl.id) &&
        isl.troops >= cfg.minTroopsToSend,
    );
    if (ownedReady.length === 0) {
      return;
    }

    const allEnemies = islands.filter((isl) => isl.faction !== cfg.faction);
    if (allEnemies.length === 0) {
      return;
    }

    const isEarlyGame = elapsedTime < earlyGameSeconds;
    const nonPlayerTargets = allEnemies.filter((isl) => isl.faction !== 'player');
    const candidateTargets =
      isEarlyGame && nonPlayerTargets.length > 0 ? nonPlayerTargets : allEnemies;

    let bestSourceIds: string[] = [];
    let bestTargetId: string | null = null;
    let bestScore = -Infinity;

    // 1. Evaluate 100%-dispatch attacks where source.troops >= effectiveDefense + 3
    for (const source of ownedReady) {
      for (const target of candidateTargets) {
        const score = this.scoreAttack(cfg, isEarlyGame, source, target);
        if (score > bestScore) {
          bestScore = score;
          bestSourceIds = [source.id];
          bestTargetId = target.id;
        }
      }
    }

    // 2. If early game blocked player targets and no non-player attack qualified, allow player check only if massive lead
    if (bestTargetId === null && isEarlyGame) {
      for (const source of ownedReady) {
        for (const target of allEnemies) {
          if (target.faction !== 'player') {
            continue;
          }
          const score = this.scoreAttack(cfg, isEarlyGame, source, target);
          if (score > bestScore) {
            bestScore = score;
            bestSourceIds = [source.id];
            bestTargetId = target.id;
          }
        }
      }
    }

    // 3. Optional coordinated 2-territory strike on higher/boss stages
    if (cfg.coordinatedAttack && ownedReady.length >= 2) {
      const sortedOwned = [...ownedReady].sort((a, b) => b.troops - a.troops).slice(0, 3);
      for (const target of candidateTargets) {
        if (target.troops < 14 && target.type !== 'citadel' && target.type !== 'fortress') {
          continue;
        }
        const pair = [...sortedOwned]
          .sort(
            (a, b) =>
              Math.hypot(a.nx - target.nx, a.ny - target.ny) -
              Math.hypot(b.nx - target.nx, b.ny - target.ny),
          )
          .slice(0, 2);

        const combinedTroops = pair[0].troops + pair[1].troops;
        const toughness = target.type === 'fortress' ? 1.35 : 1.0;
        const effectiveDefense = Math.ceil(target.troops * toughness);
        if (combinedTroops < effectiveDefense + 4) {
          continue;
        }
        const avgDist =
          (Math.hypot(target.nx - pair[0].nx, target.ny - pair[0].ny) +
            Math.hypot(target.nx - pair[1].nx, target.ny - pair[1].ny)) *
          0.5;
        const advantage = combinedTroops - effectiveDefense;
        const pairScore = advantage * 1.4 - avgDist * 28 + (target.type === 'citadel' ? 10 : 4);
        if (pairScore > bestScore) {
          bestScore = pairScore;
          bestSourceIds = [pair[0].id, pair[1].id];
          bestTargetId = target.id;
        }
      }
    }

    // 4. Fallback friendly reinforcement when a rear territory holds >= 12 troops
    if (bestTargetId === null) {
      const friendlyAll = islands.filter((isl) => isl.faction === cfg.faction);
      if (friendlyAll.length >= 2) {
        for (const source of ownedReady) {
          if (source.troops < 12) {
            continue;
          }
          for (const ally of friendlyAll) {
            if (ally.id === source.id || ally.troops >= source.troops - 2) {
              continue;
            }
            const dist = Math.hypot(ally.nx - source.nx, ally.ny - source.ny);
            const score = (source.troops - ally.troops) * 0.8 - dist * 16;
            if (score > bestScore) {
              bestScore = score;
              bestSourceIds = [source.id];
              bestTargetId = ally.id;
            }
          }
        }
      }
    }

    if (bestTargetId && bestSourceIds.length > 0 && bestScore > -15) {
      dispatch(bestSourceIds, bestTargetId, cfg.faction);
    }
  }

  private scoreAttack(
    cfg: AiFactionConfig,
    isEarlyGame: boolean,
    source: Island,
    target: Island,
  ): number {
    const toughness = target.type === 'fortress' ? 1.35 : 1.0;
    const effectiveDefense = Math.ceil(target.troops * toughness);
    const advantage = source.troops - effectiveDefense;

    if (advantage < 3) {
      return -Infinity;
    }

    const dist = Math.hypot(target.nx - source.nx, target.ny - source.ny);

    let typeBonus = 0;
    if (target.type === 'citadel') {
      typeBonus = 7;
    } else if (target.type === 'harbor') {
      typeBonus = 4;
    } else if (target.type === 'fortress') {
      typeBonus = 2;
    }

    let targetWeight = 0;
    if (isEarlyGame) {
      if (target.faction === 'neutral') {
        targetWeight = 18;
      } else if (target.faction !== 'player') {
        targetWeight = 12;
      } else {
        targetWeight = -20;
      }
    } else if (cfg.personality === 'expander') {
      targetWeight = target.faction === 'neutral' ? 9 : target.faction === 'player' ? 5 : 6;
    } else if (cfg.personality === 'opportunist') {
      const weakBonus = target.troops <= 8 ? 8 : 0;
      targetWeight = weakBonus + (target.faction === 'neutral' ? 4 : 7);
    } else {
      targetWeight = target.faction === 'neutral' ? 4 : target.faction === 'player' ? 8 : 7;
    }

    const harborOriginBonus = source.type === 'harbor' ? 2 : 0;

    return advantage * 1.5 - dist * 28 + typeBonus + targetWeight + harborOriginBonus;
  }
}
