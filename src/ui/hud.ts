import {
  getCoinBonusMultiplier,
  getNextLockedSkin,
  getPlayerProduceSpeed,
  getPlayerStartUnits,
  getScaledWarChestCoins,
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

function renderSkinSvg(skin: PinSkinId, size = 22, silhouette = false): string {
  const fill = silhouette ? '#1E293B' : '#1D4ED8';
  const stroke = silhouette ? '#475569' : '#FFFFFF';
  if (skin === 'classic') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="${fill}" stroke="${stroke}" stroke-width="2"/></svg>`;
  }
  if (skin === 'shield') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path d="M5 6 C12 3 12 3 19 6 L18 13 C16 18 12 21 12 21 C12 21 8 18 6 13 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/></svg>`;
  }
  if (skin === 'hex') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><polygon points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><polygon points="12,2 14.9,8.4 21.8,9.2 16.6,13.9 18,20.8 12,17.3 6,20.8 7.4,13.9 2.2,9.2 9.1,8.4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/></svg>`;
}

function renderWarChestSvg(size = 38): string {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24">
    <path d="M4 10h16v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9z" fill="#F59E0B" stroke="#92400E" stroke-width="1.6"/>
    <path d="M3 9c0-2.8 4-5 9-5s9 2.2 9 5v2H3V9z" fill="#FDE047" stroke="#92400E" stroke-width="1.6"/>
    <rect x="10" y="9" width="4" height="4.5" rx="1" fill="#FEF3C7" stroke="#92400E" stroke-width="1.4"/>
    <circle cx="12" cy="11.2" r="0.8" fill="#92400E"/>
  </svg>`;
}

/**
 * Ultra-minimal gameplay HUD + 4-Beat Retention Meta-Loop + Full-Screen Continent Hub.
 */
export class HudController {
  private readonly root: HTMLElement;
  private readonly totalLevels: number;
  private readonly options: HudOptions;

  private readonly topBarEl: HTMLElement;
  private readonly levelPillEl: HTMLElement;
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
      <div class="hud-top-bar" id="hud-top-bar">
        <button type="button" class="hud-icon-btn" id="btn-hub" aria-label="Region Hub">&lt;</button>
        <div class="hud-balance-bar" id="hud-balance-bar" aria-label="Territory Balance"></div>
        <div class="hud-actions">
          <button type="button" class="hud-icon-btn" id="btn-mute" aria-label="Toggle Sound" aria-pressed="${String(options.initialMuted)}">
            ${options.initialMuted ? '&#128263;' : '&#128266;'}
          </button>
          <button type="button" class="hud-icon-btn" id="btn-restart" aria-label="Restart Level">&#8635;</button>
        </div>
      </div>
      <div class="hud-level-pill" id="hud-level-pill">LVL 1</div>
      <div class="overlay-host is-hidden" id="overlay-host"></div>
    `;

    this.topBarEl = this.queryRequired('#hud-top-bar');
    this.levelPillEl = this.queryRequired('#hud-level-pill');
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

  public setLevel(level: LevelConfig, fadeFromHub = false): void {
    this.lastSignature = '';
    this.levelPillEl.textContent = `LVL ${level.id}`;
    if (fadeFromHub) {
      this.fadeOutHub();
    } else {
      this.closeOverlay();
    }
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
    this.topBarEl.classList.remove('is-hidden');
    this.levelPillEl.classList.remove('is-hidden');
    this.overlayHostEl.classList.remove('is-hub-fullscreen');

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

    const claimedChest = bonusCoins > 0;
    const claimedAny = Boolean(unlockedSkin || claimedChest);
    const filledCount = claimedAny ? 4 : Math.max(0, Math.min(4, progress.giftProgress));
    const canClaim = !claimedAny && filledCount >= 4;
    const nextSkin = unlockedSkin ?? getNextLockedSkin(progress.unlockedSkins);
    const isWarChestTrack = !unlockedSkin && nextSkin === null;
    const warChestCoins = bonusCoins > 0 ? bonusCoins : getScaledWarChestCoins(progress);
    const formattedChest = warChestCoins.toLocaleString('en-US');

    const segsHtml = Array.from({ length: 4 }, (_, i) => {
      const filled = i < filledCount ? 'is-filled' : '';
      const gold = isWarChestTrack ? 'is-gold' : '';
      return `<div class="gift-seg ${filled} ${gold}"></div>`;
    }).join('');

    const emblemHtml = isWarChestTrack
      ? `<div class="meta-emblem is-war-chest ${claimedChest ? 'is-unlock-burst' : ''}">${renderWarChestSvg(40)}</div>`
      : `<div class="meta-emblem is-gift ${unlockedSkin ? 'is-unlock-burst' : ''}">
          <svg width="38" height="38" viewBox="0 0 24 24">
            <rect x="4" y="10" width="16" height="10" rx="2" fill="#4ADE80" stroke="#15803D" stroke-width="1.6"/>
            <rect x="3" y="7" width="18" height="4" rx="1" fill="#86EFAC" stroke="#15803D" stroke-width="1.6"/>
            <line x1="12" y1="7" x2="12" y2="20" stroke="#15803D" stroke-width="1.8"/>
          </svg>
        </div>`;

    const badgeText = unlockedSkin
      ? 'SKIN UNLOCKED!'
      : isWarChestTrack
        ? claimedChest
          ? 'WAR CHEST CLAIMED!'
          : 'WAR CHEST'
        : 'REWARD TRACK';

    const titleText = isWarChestTrack ? 'WAR CHEST' : 'GIFT';

    let previewCardHtml = '';
    if (unlockedSkin) {
      previewCardHtml = `
        <div class="gift-preview-card is-unlock-burst">
          ${renderSkinSvg(unlockedSkin, 28, false)}
          <span>Unlocked: ${SKIN_LABELS[unlockedSkin]}!</span>
        </div>
      `;
    } else if (nextSkin) {
      const text = canClaim ? 'Mystery Skin Ready!' : 'Next Skin at 4/4';
      previewCardHtml = `
        <div class="gift-preview-card is-silhouette" id="gift-silhouette-preview">
          <div class="gift-silhouette-stage">
            ${renderSkinSvg(nextSkin, 30, true)}
            <span class="gift-mystery-badge">?</span>
          </div>
          <span>${text}</span>
        </div>
      `;
    } else {
      const text = claimedChest
        ? `Bonus: +${formattedChest} Coins!`
        : canClaim
          ? `War Chest Ready: +${formattedChest} Coins!`
          : `War Chest: +${formattedChest} Coins at 4/4`;
      previewCardHtml = `
        <div class="gift-preview-card is-war-chest ${claimedChest ? 'is-unlock-burst' : ''}" id="gift-war-chest-preview">
          ${renderWarChestSvg(28)}
          <span>${text}</span>
        </div>
      `;
    }

    const btnHtml = canClaim
      ? `<button type="button" class="meta-btn-primary ${isWarChestTrack ? 'is-gold-claim' : 'is-claim'}" id="btn-claim-gift">${isWarChestTrack ? 'OPEN CHEST' : 'CLAIM'}</button>`
      : `<button type="button" class="meta-btn-primary" id="btn-continue">CONTINUE</button>`;

    this.overlayHostEl.innerHTML = `
      <div class="meta-card ${isWarChestTrack ? 'is-war-chest-card' : ''}">
        ${emblemHtml}
        <div class="meta-badge ${isWarChestTrack ? 'is-war-chest' : 'is-gift'}">${badgeText}</div>
        <h1 class="meta-title">${titleText}</h1>
        <div class="gift-segments">${segsHtml}</div>
        <div class="gift-progress-label ${isWarChestTrack ? 'is-war-chest' : ''}" id="gift-progress-text">${filledCount}/4</div>
        ${previewCardHtml}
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
    this.topBarEl.classList.add('is-hidden');
    this.levelPillEl.classList.add('is-hidden');
    this.overlayHostEl.classList.remove('is-hub-exiting');
    this.overlayHostEl.classList.add('is-hub-fullscreen');

    const startCost = getUpgradeCost(progress.startUnitsLvl);
    const speedCost = getUpgradeCost(progress.produceSpeedLvl);
    const coinCost = getUpgradeCost(progress.coinBonusLvl);

    const startTroops = getPlayerStartUnits(progress.startUnitsLvl);
    const startDelta = progress.startUnitsLvl < 4 ? '+2' : '+1';
    const speedRate = getPlayerProduceSpeed(progress.produceSpeedLvl).toFixed(2);
    const coinMultPct = Math.round(getCoinBonusMultiplier(progress.coinBonusLvl) * 100);

    const skinButtonsHtml = PIN_SKIN_ORDER.map((skin) => {
      const unlocked = progress.unlockedSkins.includes(skin);
      const active = progress.selectedSkin === skin;
      return `<button type="button" class="hub-skin-btn ${active ? 'is-active' : ''}" data-skin="${skin}" ${unlocked ? '' : 'disabled'} title="${SKIN_LABELS[skin]}">${renderSkinSvg(skin, 18)}</button>`;
    }).join('');

    this.overlayHostEl.innerHTML = `
      <div class="hub-fs-top">
        <div class="hub-coins-pill" id="hub-coins-pill">
          <span class="coin-dot">$</span>
          <span id="hub-coins-val">${progress.coins}</span>
        </div>
        <div class="hub-fs-stage-pill">${upcomingLevel.regionName} · Stage ${upcomingLevel.id}/${this.totalLevels}${progress.worldTourTier >= 2 ? ` · T${progress.worldTourTier}` : ''}</div>
        <div class="hub-skin-row">${skinButtonsHtml}</div>
      </div>

      <div class="hub-fs-bottom">
        <button type="button" class="hub-tap-play-btn" id="btn-tap-play">TAP TO PLAY</button>
        <div class="hub-upgrades-grid">
          <button type="button" class="upg-card is-blue" id="btn-upg-start" ${progress.coins < startCost ? 'disabled' : ''}>
            <span class="upg-title">START UNITS</span>
            <span class="upg-stat">${startTroops} (${startDelta})</span>
            <span class="upg-lvl">Lv ${progress.startUnitsLvl}</span>
            <span class="upg-cost">$ ${startCost}</span>
          </button>
          <button type="button" class="upg-card is-green" id="btn-upg-speed" ${progress.coins < speedCost ? 'disabled' : ''}>
            <span class="upg-title">PRODUCE SPEED</span>
            <span class="upg-stat">${speedRate}/s</span>
            <span class="upg-lvl">Lv ${progress.produceSpeedLvl}</span>
            <span class="upg-cost">$ ${speedCost}</span>
          </button>
          <button type="button" class="upg-card is-amber" id="btn-upg-coins" ${progress.coins < coinCost ? 'disabled' : ''}>
            <span class="upg-title">COIN BONUS</span>
            <span class="upg-stat">${coinMultPct}%</span>
            <span class="upg-lvl">Lv ${progress.coinBonusLvl}</span>
            <span class="upg-cost">$ ${coinCost}</span>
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

  public fadeOutHub(): void {
    this.stopRollup();
    this.overlayMode = 'playing';
    this.topBarEl.classList.remove('is-hidden');
    this.levelPillEl.classList.remove('is-hidden');
    this.overlayHostEl.classList.add('is-hub-exiting');
    window.setTimeout(() => {
      if (this.overlayMode === 'playing' && this.overlayHostEl.classList.contains('is-hub-exiting')) {
        this.overlayHostEl.classList.remove('is-hub-fullscreen', 'is-hub-exiting');
        this.overlayHostEl.classList.add('is-hidden');
        this.overlayHostEl.innerHTML = '';
      }
    }, 180);
  }

  public closeOverlay(): void {
    this.stopRollup();
    this.overlayMode = 'playing';
    this.topBarEl.classList.remove('is-hidden');
    this.levelPillEl.classList.remove('is-hidden');
    this.overlayHostEl.classList.remove('is-hub-fullscreen', 'is-hub-exiting');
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
