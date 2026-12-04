import { getRegionContinent } from '../game/levels';
import {
  getNextLockedSkin,
  getPlayerProduceSpeed,
  getUpgradeCost,
  getWinStreakMultiplier,
  type SavedProgress,
} from '../game/storage';
import {
  PIN_SKIN_ORDER,
  type Faction,
  type FactionBalance,
  type GameState,
  type LevelConfig,
  type PinSkinId,
} from '../game/types';

export type OverlayMode = 'playing' | 'victory' | 'defeat' | 'gift' | 'hub';

export type UpgradeKind = 'start' | 'speed' | 'coins';

export interface HudOptions {
  root: HTMLElement;
  totalLevels: number;
  initialMuted: boolean;
  onRestart: () => void;
  onToggleMute: () => boolean;
  onOpenHub: () => void;
  onTapPlay: () => void;
  onContinueFromGift: () => void;
  onClaimGift: () => { unlockedSkin: PinSkinId | null; bonusCoins: number };
  onBuyUpgrade: (kind: UpgradeKind) => boolean;
  onSelectSkin: (skin: PinSkinId) => void;
  onCoinTick: (step: number) => void;
}

const FACTION_COLOR_CLASSES: Record<Faction, string> = {
  player: 'player',
  neutral: 'neutral',
  red: 'red',
  green: 'green',
  purple: 'purple',
};

const SKIN_LABELS: Record<PinSkinId, string> = {
  classic: 'Classic Circle',
  shield: 'Rounded Shield',
  hex: 'Hex Turret',
  star: 'Star Citadel',
};

function renderSkinSvg(skin: PinSkinId, size = 22): string {
  if (skin === 'classic') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="2"/></svg>`;
  }
  if (skin === 'shield') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path d="M5 6 C12 3 12 3 19 6 L18 13 C16 18 12 21 12 21 C12 21 8 18 6 13 Z" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="1.8"/></svg>`;
  }
  if (skin === 'hex') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="1.8"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><polygon points="12,2 14.9,8.4 21.8,9.2 16.6,13.9 18,20.8 12,17.3 6,20.8 7.4,13.9 2.2,9.2 9.1,8.4" fill="#1D4ED8" stroke="#FFFFFF" stroke-width="1.5"/></svg>`;
}

function renderContinentSilhouetteSvg(upcomingLevel: LevelConfig): string {
  const continent = getRegionContinent(upcomingLevel.regionId);
  const slicesHtml = continent.slices
    .map((slice) => {
      const isConquered = slice.levelId < upcomingLevel.id;
      const isActive = slice.levelId === upcomingLevel.id;
      const fill = isConquered ? '#60A5FA' : isActive ? '#93C5FD' : '#CBD5E1';
      const stroke = isActive ? '#1D4ED8' : '#FFFFFF';
      const strokeW = isActive ? '2.4' : '2';
      const polys = [slice.macroPolygon, ...(slice.extraPolygons ?? [])];
      return polys
        .map((poly) => {
          const pts = poly
            .map(([x, y]) => `${(x * 100).toFixed(1)},${(y * 100).toFixed(1)}`)
            .join(' ');
          return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}" stroke-linejoin="round"/>`;
        })
        .join('');
    })
    .join('');

  return `<svg width="112" height="94" viewBox="0 0 100 100">${slicesHtml}</svg>`;
}

/**
 * Ultra-minimal gameplay HUD + 4-Beat Retention Meta-Loop overlays.
 */
export class HudController {
  private readonly root: HTMLElement;
  private readonly totalLevels: number;
  private readonly options: HudOptions;

  private readonly barEl: HTMLElement;
  private readonly muteBtnEl: HTMLButtonElement;
  private readonly overlayHostEl: HTMLElement;

  private segEls = new Map<Faction, HTMLElement>();
  private lastFactionSetKey = '';
  private lastSignature = '';
  private overlayMode: OverlayMode = 'playing';
  private rollupRafId: number | null = null;

  private latestProgress: SavedProgress | null = null;
  private lastOutcomeCoins = 0;

  constructor(options: HudOptions) {
    this.root = options.root;
    this.totalLevels = options.totalLevels;
    this.options = options;

    this.root.innerHTML = `
      <div class="hud-top-bar">
        <button type="button" class="hud-icon-btn" id="btn-hub" aria-label="Region Hub">&lt;</button>
        <div class="hud-balance-bar" id="hud-balance-bar" aria-label="Territory Balance"></div>
        <div class="hud-actions">
          <button type="button" class="hud-icon-btn" id="btn-mute" aria-label="Toggle Sound" aria-pressed="${String(options.initialMuted)}">
            ${options.initialMuted ? '&#128263;' : '&#128266;'}
          </button>
          <button type="button" class="hud-icon-btn" id="btn-restart" aria-label="Restart Level">&#8635;</button>
        </div>
      </div>
      <div class="overlay-host is-hidden" id="overlay-host"></div>
    `;

    this.barEl = this.queryRequired('#hud-balance-bar');
    this.muteBtnEl = this.queryRequired('#btn-mute') as HTMLButtonElement;
    this.overlayHostEl = this.queryRequired('#overlay-host');

    this.queryRequired('#btn-hub').addEventListener('click', () => this.options.onOpenHub());
    this.queryRequired('#btn-restart').addEventListener('click', () => this.options.onRestart());
    this.muteBtnEl.addEventListener('click', () => {
      const muted = this.options.onToggleMute();
      this.syncMuteButton(muted);
    });
  }

  public getOverlayMode(): OverlayMode {
    return this.overlayMode;
  }

  public setLevel(_level: LevelConfig): void {
    this.lastSignature = '';
    this.closeOverlay();
  }

  public syncMuteButton(muted: boolean): void {
    this.muteBtnEl.setAttribute('aria-pressed', String(muted));
    this.muteBtnEl.classList.toggle('is-muted', muted);
    this.muteBtnEl.innerHTML = muted ? '&#128263;' : '&#128266;';
  }

  public update(balance: FactionBalance): void {
    this.ensureFactionElements(balance.activeFactions);

    const signature = balance.activeFactions
      .map((f) => `${f}:${balance.troops[f]}`)
      .join('|');

    if (signature !== this.lastSignature) {
      this.lastSignature = signature;

      let total = 0;
      for (const f of balance.activeFactions) {
        total += balance.troops[f];
      }
      const safeTotal = Math.max(1, total);

      for (const f of balance.activeFactions) {
        const segEl = this.segEls.get(f);
        if (segEl) {
          const pct = (balance.troops[f] / safeTotal) * 100;
          segEl.style.width = `${pct.toFixed(1)}%`;
        }
      }
    }
  }

  public showOutcome(
    outcome: Exclude<GameState, 'playing'>,
    coinsEarned: number,
    level: LevelConfig,
    progress: SavedProgress,
  ): void {
    this.latestProgress = progress;
    this.lastOutcomeCoins = coinsEarned;
    this.overlayMode = outcome;

    const isVictory = outcome === 'victory';
    const emblemSvg = isVictory
      ? `<svg width="42" height="42" viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="#FACC15" stroke="#A16207" stroke-width="1.5"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" fill="none" stroke="#A16207" stroke-width="1.5"/><path d="M12 14v4M8 20h8" stroke="#A16207" stroke-width="1.8" stroke-linecap="round"/></svg>`
      : `<svg width="40" height="40" viewBox="0 0 24 24"><path d="M5 5h14v7c0 4.5-7 8-7 8s-7-3.5-7-8V5z" fill="#FCA5A5" stroke="#B91C1C" stroke-width="1.6"/></svg>`;

    const actionsHtml = isVictory
      ? `<button type="button" class="meta-btn-primary" id="btn-continue">CONTINUE</button>`
      : `
        <button type="button" class="meta-btn-primary" id="btn-play-again">RETRY</button>
        <button type="button" class="meta-btn-secondary" id="btn-open-hub">UPGRADES</button>
      `;

    const streakMult = getWinStreakMultiplier(progress.winStreak);
    const streakHtml =
      isVictory && progress.winStreak >= 2
        ? `<div class="streak-pill" id="victory-streak-pill">STREAK x${streakMult.toFixed(1)}</div>`
        : '';

    this.overlayHostEl.innerHTML = `
      <div class="meta-card">
        <div class="meta-emblem ${isVictory ? 'is-victory' : 'is-defeat'}">${emblemSvg}</div>
        <div class="meta-badge ${isVictory ? '' : 'is-defeat'}">
          ${level.regionName} · Stage ${level.id}/${this.totalLevels}
        </div>
        <h1 class="meta-title">${isVictory ? 'VICTORY!' : 'DEFEAT'}</h1>
        <p class="meta-sub">${isVictory ? `${level.name} conquered` : 'Consolation reward earned'}</p>
        ${streakHtml}
        <div class="coin-rollup-box">
          <span class="coin-dot">$</span>
          <span class="coin-rollup-value" id="coin-rollup-value">+0</span>
        </div>
        <div class="meta-actions">${actionsHtml}</div>
      </div>
    `;
    this.overlayHostEl.classList.remove('is-hidden');

    const rollupEl = this.queryRequired('#coin-rollup-value');
    this.animateCoinRollup(rollupEl, coinsEarned);

    if (isVictory) {
      this.queryRequired('#btn-continue').addEventListener('click', () => {
        this.showGiftCard(this.latestProgress ?? progress);
      });
    } else {
      this.queryRequired('#btn-play-again').addEventListener('click', () => {
        this.options.onRestart();
      });
      this.queryRequired('#btn-open-hub').addEventListener('click', () => {
        this.options.onOpenHub();
      });
    }
  }

  public showGiftCard(progress: SavedProgress, unlockedSkin: PinSkinId | null = null, bonusCoins = 0): void {
    this.latestProgress = progress;
    this.overlayMode = 'gift';

    const filledCount = unlockedSkin ? 4 : Math.max(0, Math.min(4, progress.giftProgress));
    const canClaim = !unlockedSkin && filledCount >= 4;
    const nextSkin = unlockedSkin ?? getNextLockedSkin(progress.unlockedSkins);
    const previewSkin = nextSkin ?? progress.selectedSkin;

    const segsHtml = Array.from({ length: 4 }, (_, i) => {
      const filled = i < filledCount ? 'is-filled' : '';
      return `<div class="gift-seg ${filled}"></div>`;
    }).join('');

    const previewText = unlockedSkin
      ? `Unlocked: ${SKIN_LABELS[unlockedSkin]}!`
      : nextSkin
        ? `Next Skin: ${SKIN_LABELS[nextSkin]}`
        : bonusCoins > 0
          ? `Bonus: +${bonusCoins} Coins!`
          : 'All Skins Unlocked (+300 Coins at 4/4)';

    const btnHtml = canClaim
      ? `<button type="button" class="meta-btn-primary is-claim" id="btn-claim-gift">CLAIM</button>`
      : `<button type="button" class="meta-btn-primary" id="btn-continue">CONTINUE</button>`;

    this.overlayHostEl.innerHTML = `
      <div class="meta-card">
        <div class="meta-emblem is-gift">
          <svg width="38" height="38" viewBox="0 0 24 24">
            <rect x="4" y="10" width="16" height="10" rx="2" fill="#4ADE80" stroke="#15803D" stroke-width="1.6"/>
            <rect x="3" y="7" width="18" height="4" rx="1" fill="#86EFAC" stroke="#15803D" stroke-width="1.6"/>
            <line x1="12" y1="7" x2="12" y2="20" stroke="#15803D" stroke-width="1.8"/>
          </svg>
        </div>
        <div class="meta-badge is-gift">${unlockedSkin ? 'UNLOCKED!' : 'REWARD TRACK'}</div>
        <h1 class="meta-title">GIFT</h1>
        <div class="gift-segments">${segsHtml}</div>
        <div class="gift-progress-label" id="gift-progress-text">${filledCount}/4</div>
        <div class="gift-preview-card">
          ${renderSkinSvg(previewSkin, 24)}
          <span>${previewText}</span>
        </div>
        <div class="meta-actions">${btnHtml}</div>
      </div>
    `;
    this.overlayHostEl.classList.remove('is-hidden');

    if (canClaim) {
      this.queryRequired('#btn-claim-gift').addEventListener('click', () => {
        const res = this.options.onClaimGift();
        this.showGiftCard(progress, res.unlockedSkin, res.bonusCoins);
      });
    } else {
      this.queryRequired('#btn-continue').addEventListener('click', () => {
        this.options.onContinueFromGift();
      });
    }
  }

  public showHub(upcomingLevel: LevelConfig, progress: SavedProgress): void {
    this.latestProgress = progress;
    this.overlayMode = 'hub';

    const startCost = getUpgradeCost(progress.startUnitsLvl);
    const speedCost = getUpgradeCost(progress.produceSpeedLvl);
    const coinCost = getUpgradeCost(progress.coinBonusLvl);

    const startTroops = 10 + (progress.startUnitsLvl - 1) * 2;
    const speedRate = getPlayerProduceSpeed(progress.produceSpeedLvl).toFixed(2);
    const coinMultPct = 100 + (progress.coinBonusLvl - 1) * 25;

    const skinButtonsHtml = PIN_SKIN_ORDER.map((skin) => {
      const unlocked = progress.unlockedSkins.includes(skin);
      const active = progress.selectedSkin === skin;
      return `<button type="button" class="hub-skin-btn ${active ? 'is-active' : ''}" data-skin="${skin}" ${unlocked ? '' : 'disabled'} title="${SKIN_LABELS[skin]}">${renderSkinSvg(skin, 18)}</button>`;
    }).join('');

    this.overlayHostEl.innerHTML = `
      <div class="meta-card is-hub">
        <div class="hub-header">
          <div class="hub-coins-pill" id="hub-coins-pill">
            <span class="coin-dot">$</span>
            <span id="hub-coins-val">${progress.coins}</span>
          </div>
          <div class="hub-skin-row">${skinButtonsHtml}</div>
        </div>
        <div class="hub-region-stage">${upcomingLevel.regionName} · Stage ${upcomingLevel.id}/${this.totalLevels}</div>
        <div class="hub-silhouette-box">${renderContinentSilhouetteSvg(upcomingLevel)}</div>
        <button type="button" class="hub-tap-play-btn" id="btn-tap-play">TAP TO PLAY</button>
        <div class="hub-upgrades-grid">
          <button type="button" class="upg-card" id="btn-upg-start" ${progress.coins < startCost ? 'disabled' : ''}>
            <span class="upg-title">START UNITS</span>
            <span class="upg-stat">${startTroops} (+2)</span>
            <span class="upg-lvl">Lv ${progress.startUnitsLvl}</span>
            <span class="upg-cost">${startCost}</span>
          </button>
          <button type="button" class="upg-card" id="btn-upg-speed" ${progress.coins < speedCost ? 'disabled' : ''}>
            <span class="upg-title">PRODUCE SPEED</span>
            <span class="upg-stat">${speedRate}/s</span>
            <span class="upg-lvl">Lv ${progress.produceSpeedLvl}</span>
            <span class="upg-cost">${speedCost}</span>
          </button>
          <button type="button" class="upg-card" id="btn-upg-coins" ${progress.coins < coinCost ? 'disabled' : ''}>
            <span class="upg-title">COIN BONUS</span>
            <span class="upg-stat">${coinMultPct}%</span>
            <span class="upg-lvl">Lv ${progress.coinBonusLvl}</span>
            <span class="upg-cost">${coinCost}</span>
          </button>
        </div>
      </div>
    `;
    this.overlayHostEl.classList.remove('is-hidden');

    this.queryRequired('#btn-tap-play').addEventListener('click', () => {
      this.options.onTapPlay();
    });
    this.queryRequired('#btn-upg-start').addEventListener('click', () => {
      if (this.options.onBuyUpgrade('start')) {
        this.showHub(upcomingLevel, progress);
      }
    });
    this.queryRequired('#btn-upg-speed').addEventListener('click', () => {
      if (this.options.onBuyUpgrade('speed')) {
        this.showHub(upcomingLevel, progress);
      }
    });
    this.queryRequired('#btn-upg-coins').addEventListener('click', () => {
      if (this.options.onBuyUpgrade('coins')) {
        this.showHub(upcomingLevel, progress);
      }
    });

    const skinEls = this.overlayHostEl.querySelectorAll<HTMLButtonElement>('[data-skin]');
    skinEls.forEach((btn) => {
      btn.addEventListener('click', () => {
        const skin = btn.dataset.skin as PinSkinId | undefined;
        if (skin && progress.unlockedSkins.includes(skin)) {
          this.options.onSelectSkin(skin);
          this.showHub(upcomingLevel, progress);
        }
      });
    });
  }

  public closeOverlay(): void {
    this.stopRollup();
    this.overlayMode = 'playing';
    this.overlayHostEl.classList.add('is-hidden');
    this.overlayHostEl.innerHTML = '';
  }

  public getLastOutcomeCoins(): number {
    return this.lastOutcomeCoins;
  }

  private stopRollup(): void {
    if (this.rollupRafId !== null) {
      cancelAnimationFrame(this.rollupRafId);
      this.rollupRafId = null;
    }
  }

  private animateCoinRollup(el: HTMLElement, target: number): void {
    this.stopRollup();
    const duration = 520;
    const startTime = performance.now();
    let tickStep = 0;

    const stepFrame = (now: number): void => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(target * eased);
      el.textContent = `+${val}`;
      if (t < 1) {
        this.options.onCoinTick(tickStep++);
        this.rollupRafId = requestAnimationFrame(stepFrame);
      } else {
        el.textContent = `+${target}`;
        this.rollupRafId = null;
      }
    };

    this.rollupRafId = requestAnimationFrame(stepFrame);
  }

  private ensureFactionElements(factions: readonly Faction[]): void {
    const key = factions.join(',');
    if (key === this.lastFactionSetKey) {
      return;
    }
    this.lastFactionSetKey = key;
    this.barEl.innerHTML = '';
    this.segEls.clear();

    for (const faction of factions) {
      const cls = FACTION_COLOR_CLASSES[faction];
      const segDiv = document.createElement('div');
      segDiv.className = `hud-seg hud-seg-${cls}`;
      segDiv.id = `hud-seg-${cls}`;
      this.barEl.appendChild(segDiv);
      this.segEls.set(faction, segDiv);
    }
  }

  private queryRequired(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) {
      throw new Error(`Missing HUD element: ${selector}`);
    }
    return el;
  }
}
