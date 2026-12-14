import {
  buildOrganicContinentSlices,
  getPolygonsBounds,
  transformPointBetweenBounds,
  type OrganicRegionSlice,
  type PolygonBounds,
} from '../game/geometry';
import { getRegionContinent } from '../game/levels';
import type { Simulation } from '../game/simulation';
import type {
  DragState,
  Faction,
  Island,
  LevelConfig,
  PinSkinId,
  Point2D,
  RegionId,
  SimEvent,
  TroopUnit,
  ViewportTransform,
} from '../game/types';
import { computeViewport, worldToScreen } from '../game/types';

interface FactionPalette {
  fill: string;
  pin: string;
  pinBorder: string;
  unitFill: string;
  spark: string;
}

const SEA_BG = '#DCE4EA';

const PALETTES: Record<Faction, FactionPalette> = {
  player: {
    fill: '#60A5FA',
    pin: '#1D4ED8',
    pinBorder: '#FFFFFF',
    unitFill: '#2563EB',
    spark: '#93C5FD',
  },
  red: {
    fill: '#F87171',
    pin: '#B91C1C',
    pinBorder: '#FFFFFF',
    unitFill: '#DC2626',
    spark: '#FCA5A5',
  },
  green: {
    fill: '#4ADE80',
    pin: '#15803D',
    pinBorder: '#FFFFFF',
    unitFill: '#16A34A',
    spark: '#86EFAC',
  },
  purple: {
    fill: '#C084FC',
    pin: '#7E22CE',
    pinBorder: '#FFFFFF',
    unitFill: '#9333EA',
    spark: '#E9D5FF',
  },
  neutral: {
    fill: '#9CA3AF',
    pin: '#FFFFFF',
    pinBorder: '#64748B',
    unitFill: '#64748B',
    spark: '#E2E8F0',
  },
};

interface BurstParticle {
  nx: number;
  ny: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ShockwaveRing {
  nx: number;
  ny: number;
  baseRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

/**
 * High-DPI Canvas 2D renderer for IsleFront's anti-fatigue interlocking
 * fictional continents, skinned pins, 3-wide marching phalanxes, and clean VFX.
 */
export class CanvasRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private viewport: ViewportTransform;
  private dpr = 1;
  private selectedSkin: PinSkinId = 'classic';

  private particles: BurstParticle[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private readonly organicContinentCache = new Map<number, OrganicRegionSlice[]>();
  private animTime = 0;
  private introTimer = 0.3;
  private cameraAnim: {
    active: boolean;
    mode: 'none' | 'flyZoom' | 'interSlicePan';
    duration: number;
    remaining: number;
    easeType: 'out' | 'inOut';
    startScale: number;
    startAnchorX: number;
    startAnchorY: number;
    endAnchorX: number;
    endAnchorY: number;
    startScreenX: number;
    startScreenY: number;
    endScreenX: number;
    endScreenY: number;
    currentScale: number;
  } = {
    active: false,
    mode: 'none',
    duration: 0.45,
    remaining: 0,
    easeType: 'out',
    startScale: 1,
    startAnchorX: 0,
    startAnchorY: 0,
    endAnchorX: 0,
    endAnchorY: 0,
    startScreenX: 0,
    startScreenY: 0,
    endScreenX: 0,
    endScreenY: 0,
    currentScale: 1,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Failed to initialize 2D canvas context');
    }
    this.ctx = context;
    this.viewport = computeViewport(window.innerWidth, window.innerHeight);
    this.resize();
  }

  public getViewport(): ViewportTransform {
    return this.viewport;
  }

  public setSelectedSkin(skin: PinSkinId): void {
    this.selectedSkin = skin;
  }

  public clearEffects(): void {
    this.particles = [];
    this.shockwaves = [];
  }

  public triggerIntroSettle(): void {
    this.cameraAnim.active = false;
    this.cameraAnim.mode = 'none';
    this.cameraAnim.remaining = 0;
    this.cameraAnim.currentScale = 1;
    this.introTimer = 0.3;
  }

  public triggerHubFlyZoom(level: LevelConfig): void {
    this.resize();
    const slices = this.getOrganicRegionSlices(level.regionId);
    const activeSlice = slices.find((s) => s.levelId === level.id);
    if (!activeSlice) {
      this.triggerIntroSettle();
      return;
    }

    const { hubVp, srcBounds: srcAll, dstBounds: dstHub } = this.computeHubTransform(slices);
    const sliceBounds = getPolygonsBounds([activeSlice.macroPolygon, ...activeSlice.extraPolygons]);
    const hMinMapped = transformPointBetweenBounds([sliceBounds.minX, sliceBounds.minY], srcAll, dstHub);
    const hMaxMapped = transformPointBetweenBounds([sliceBounds.maxX, sliceBounds.maxY], srcAll, dstHub);
    const hMin = worldToScreen(hubVp, hMinMapped[0], hMinMapped[1]);
    const hMax = worldToScreen(hubVp, hMaxMapped[0], hMaxMapped[1]);
    const hCenterX = (hMin.x + hMax.x) * 0.5;
    const hCenterY = (hMin.y + hMax.y) * 0.5;
    const hSpan = Math.hypot(hMax.x - hMin.x, hMax.y - hMin.y);

    const playBounds = getPolygonsBounds(level.landmasses);
    const pMin = worldToScreen(this.viewport, playBounds.minX, playBounds.minY);
    const pMax = worldToScreen(this.viewport, playBounds.maxX, playBounds.maxY);
    const pCenterX = (pMin.x + pMax.x) * 0.5;
    const pCenterY = (pMin.y + pMax.y) * 0.5;
    const pSpan = Math.hypot(pMax.x - pMin.x, pMax.y - pMin.y);

    const startScale = Math.max(0.28, Math.min(0.92, hSpan / Math.max(1, pSpan)));

    this.introTimer = 0;
    this.cameraAnim = {
      active: true,
      mode: 'flyZoom',
      duration: 0.45,
      remaining: 0.45,
      easeType: 'out',
      startScale,
      startAnchorX: pCenterX,
      startAnchorY: pCenterY,
      endAnchorX: pCenterX,
      endAnchorY: pCenterY,
      startScreenX: hCenterX,
      startScreenY: hCenterY,
      endScreenX: pCenterX,
      endScreenY: pCenterY,
      currentScale: startScale,
    };
  }

  public triggerInterSlicePan(prevLevel: LevelConfig, nextLevel: LevelConfig): void {
    this.resize();
    if (prevLevel.regionId !== nextLevel.regionId) {
      this.triggerIntroSettle();
      return;
    }

    const slices = this.getOrganicRegionSlices(nextLevel.regionId);
    const prevSlice = slices.find((s) => s.levelId === prevLevel.id);
    const nextSlice = slices.find((s) => s.levelId === nextLevel.id);
    if (!prevSlice || !nextSlice) {
      this.triggerIntroSettle();
      return;
    }

    const nextMacroBounds = getPolygonsBounds([nextSlice.macroPolygon, ...nextSlice.extraPolygons]);
    const nextPlayBounds = getPolygonsBounds(nextLevel.landmasses);
    const prevMacroBounds = getPolygonsBounds([prevSlice.macroPolygon, ...prevSlice.extraPolygons]);

    const prevInNextMinPt = transformPointBetweenBounds(
      [prevMacroBounds.minX, prevMacroBounds.minY],
      nextMacroBounds,
      nextPlayBounds,
    );
    const prevInNextMaxPt = transformPointBetweenBounds(
      [prevMacroBounds.maxX, prevMacroBounds.maxY],
      nextMacroBounds,
      nextPlayBounds,
    );
    const pinMin = worldToScreen(this.viewport, prevInNextMinPt[0], prevInNextMinPt[1]);
    const pinMax = worldToScreen(this.viewport, prevInNextMaxPt[0], prevInNextMaxPt[1]);
    const pinCx = (pinMin.x + pinMax.x) * 0.5;
    const pinCy = (pinMin.y + pinMax.y) * 0.5;
    const pinSpan = Math.hypot(pinMax.x - pinMin.x, pinMax.y - pinMin.y);

    const prevPlayBounds = getPolygonsBounds(prevLevel.landmasses);
    const prevMin = worldToScreen(this.viewport, prevPlayBounds.minX, prevPlayBounds.minY);
    const prevMax = worldToScreen(this.viewport, prevPlayBounds.maxX, prevPlayBounds.maxY);
    const prevCx = (prevMin.x + prevMax.x) * 0.5;
    const prevCy = (prevMin.y + prevMax.y) * 0.5;
    const prevSpan = Math.hypot(prevMax.x - prevMin.x, prevMax.y - prevMin.y);

    const nextMin = worldToScreen(this.viewport, nextPlayBounds.minX, nextPlayBounds.minY);
    const nextMax = worldToScreen(this.viewport, nextPlayBounds.maxX, nextPlayBounds.maxY);
    const nextCx = (nextMin.x + nextMax.x) * 0.5;
    const nextCy = (nextMin.y + nextMax.y) * 0.5;

    const startScale = Math.max(0.45, Math.min(2.0, prevSpan / Math.max(1, pinSpan)));

    this.introTimer = 0;
    this.cameraAnim = {
      active: true,
      mode: 'interSlicePan',
      duration: 0.55,
      remaining: 0.55,
      easeType: 'inOut',
      startScale,
      startAnchorX: pinCx,
      startAnchorY: pinCy,
      endAnchorX: nextCx,
      endAnchorY: nextCy,
      startScreenX: prevCx,
      startScreenY: prevCy,
      endScreenX: nextCx,
      endScreenY: nextCy,
      currentScale: startScale,
    };
  }

  public getFlyZoomState(): { active: boolean; progress: number; scale: number } {
    if (!this.cameraAnim.active || this.cameraAnim.mode !== 'flyZoom') {
      return { active: false, progress: 1, scale: 1 };
    }
    const progress = Math.max(
      0,
      Math.min(1, 1 - this.cameraAnim.remaining / this.cameraAnim.duration),
    );
    return {
      active: true,
      progress: Number(progress.toFixed(3)),
      scale: Number(this.cameraAnim.currentScale.toFixed(3)),
    };
  }

  public getCameraPanState(): {
    active: boolean;
    mode: 'none' | 'flyZoom' | 'interSlicePan';
    progress: number;
    scale: number;
    durationMs: number;
  } {
    if (!this.cameraAnim.active) {
      return { active: false, mode: 'none', progress: 1, scale: 1, durationMs: 0 };
    }
    const progress = Math.max(
      0,
      Math.min(1, 1 - this.cameraAnim.remaining / this.cameraAnim.duration),
    );
    return {
      active: true,
      mode: this.cameraAnim.mode,
      progress: Number(progress.toFixed(3)),
      scale: Number(this.cameraAnim.currentScale.toFixed(3)),
      durationMs: Math.round(this.cameraAnim.duration * 1000),
    };
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width || window.innerWidth));
    const cssH = Math.max(1, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const targetW = Math.round(cssW * dpr);
    const targetH = Math.round(cssH * dpr);

    if (this.canvas.width !== targetW || this.canvas.height !== targetH || this.dpr !== dpr) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
      this.dpr = dpr;
    }

    this.viewport = computeViewport(cssW, cssH);
  }

  public processEvents(events: readonly SimEvent[]): void {
    for (const evt of events) {
      if (evt.type === 'capture') {
        this.spawnCaptureFx(evt.nx, evt.ny, evt.newFaction);
      } else if (evt.type === 'clash') {
        this.spawnClashFx(evt.nx, evt.ny, evt.factionA, evt.factionB);
      } else if (evt.type === 'gameOver' && evt.outcome === 'victory') {
        this.spawnVictoryConfetti();
      }
    }
  }

  public render(sim: Simulation, drag: DragState, dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.animTime += safeDt;
    this.introTimer = Math.max(0, this.introTimer - safeDt);
    if (this.cameraAnim.active) {
      this.cameraAnim.remaining = Math.max(0, this.cameraAnim.remaining - safeDt);
      if (this.cameraAnim.remaining <= 0) {
        this.cameraAnim.active = false;
        this.cameraAnim.mode = 'none';
        this.cameraAnim.currentScale = 1;
      }
    }
    this.resize();
    this.updateEffects(safeDt);

    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // 1. Calm edge-to-edge slate-blue sea (zero black bars)
    ctx.fillStyle = SEA_BG;
    ctx.fillRect(0, 0, this.viewport.viewW, this.viewport.viewH);

    // 2. Smooth 450ms Hub fly-zoom OR 550ms inter-slice camera pan OR 300ms intro settle
    ctx.save();
    let pinAlpha = 1;
    if (this.cameraAnim.active) {
      const progress = Math.max(
        0,
        Math.min(1, 1 - this.cameraAnim.remaining / this.cameraAnim.duration),
      );
      const ease =
        this.cameraAnim.easeType === 'inOut'
          ? progress < 0.5
            ? 4 * progress * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 3) / 2
          : 1 - Math.pow(1 - progress, 3);
      const scale = this.cameraAnim.startScale + (1 - this.cameraAnim.startScale) * ease;
      const anchorX =
        this.cameraAnim.startAnchorX +
        (this.cameraAnim.endAnchorX - this.cameraAnim.startAnchorX) * ease;
      const anchorY =
        this.cameraAnim.startAnchorY +
        (this.cameraAnim.endAnchorY - this.cameraAnim.startAnchorY) * ease;
      const screenX =
        this.cameraAnim.startScreenX +
        (this.cameraAnim.endScreenX - this.cameraAnim.startScreenX) * ease;
      const screenY =
        this.cameraAnim.startScreenY +
        (this.cameraAnim.endScreenY - this.cameraAnim.startScreenY) * ease;
      this.cameraAnim.currentScale = scale;

      ctx.translate(screenX, screenY);
      ctx.scale(scale, scale);
      ctx.translate(-anchorX, -anchorY);
      pinAlpha =
        this.cameraAnim.mode === 'interSlicePan'
          ? Math.min(1, Math.max(0.15, (progress - 0.12) * 1.45))
          : Math.min(1, progress * 1.55);
    } else if (this.introTimer > 0) {
      const introProgress = 1 - this.introTimer / 0.3;
      const ease = 1 - Math.pow(1 - introProgress, 3);
      const zoom = 0.92 + 0.08 * ease;
      const centerX = this.viewport.originX + this.viewport.playW * 0.5;
      const centerY = this.viewport.originY + this.viewport.playH * 0.5;
      if (zoom < 0.9999) {
        ctx.translate(centerX, centerY);
        ctx.scale(zoom, zoom);
        ctx.translate(-centerX, -centerY);
      }
    }

    // 3. Macro-continent background silhouettes (conquered Blue + upcoming Gray)
    this.drawMacroContinentBackground(ctx, sim);

    // 4. Interlocking continents & province polygons
    this.drawContinents(ctx, sim);

    // 5. Shockwave rings (under pins & units)
    this.drawShockwaves(ctx);

    // 6. Drag vector & onboarding cue
    if (drag.active && drag.selectedSourceIds.length > 0) {
      this.drawDragOverlay(ctx, sim, drag);
    } else if (
      sim.level.id === 1 &&
      !sim.hasPlayerDispatched &&
      sim.gameState === 'playing' &&
      sim.level.onboardingTargetId &&
      !this.cameraAnim.active
    ) {
      this.drawOnboardingHint(ctx, sim);
    }

    // 7. 3-wide marching phalanx units
    for (const unit of sim.units) {
      this.drawTroopUnit(ctx, unit);
    }

    // 8. Clean territory pins + bold black numerals underneath
    if (pinAlpha > 0.05) {
      ctx.save();
      if (pinAlpha < 0.999) {
        ctx.globalAlpha = pinAlpha;
      }
      for (const island of sim.islands) {
        this.drawTerritoryPin(ctx, island, drag, sim.elapsedTime);
      }
      ctx.restore();
    }

    // 9. Sparks & confetti
    this.drawParticles(ctx);

    ctx.restore();
  }

  private spawnClashFx(nx: number, ny: number, factionA: Faction, factionB: Faction): void {
    this.shockwaves.push({
      nx,
      ny,
      baseRadius: 0.015,
      life: 0.22,
      maxLife: 0.22,
      color: '#FFFFFF',
    });

    if (this.particles.length > 120) {
      return;
    }

    const colors = [PALETTES[factionA].spark, PALETTES[factionB].spark, '#FFFFFF', '#FFFFFF'];
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2 + Math.random() * 0.6;
      const speed = 0.05 + Math.random() * 0.06;
      this.particles.push({
        nx,
        ny,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.2,
        maxLife: 0.2,
        size: 2.2 + Math.random() * 1.4,
        color: colors[i],
      });
    }
  }

  private spawnCaptureFx(nx: number, ny: number, faction: Faction): void {
    const color = PALETTES[faction].spark;
    this.shockwaves.push({
      nx,
      ny,
      baseRadius: 0.036,
      life: 0.42,
      maxLife: 0.42,
      color,
    });

    const count = 12;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const speed = 0.1 + Math.random() * 0.12;
      this.particles.push({
        nx,
        ny,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.38,
        maxLife: 0.38,
        size: 2.6 + Math.random() * 2.2,
        color: i % 3 === 0 ? '#FFFFFF' : color,
      });
    }
  }

  private spawnVictoryConfetti(): void {
    const colors = ['#60A5FA', '#4ADE80', '#F87171', '#C084FC', '#FACC15', '#FFFFFF'];
    for (let i = 0; i < 36; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.14 + Math.random() * 0.26;
      this.particles.push({
        nx: 0.5 + (Math.random() - 0.5) * 0.25,
        ny: 0.45 + (Math.random() - 0.5) * 0.18,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.06,
        life: 0.95,
        maxLife: 0.95,
        size: 3.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
      });
    }
  }

  private updateEffects(dt: number): void {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) {
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.nx += p.vx * dt;
      p.ny += p.vy * dt;
      p.vx *= 0.93;
      p.vy *= 0.93;
    }
  }

  private tracePolygon(
    ctx: CanvasRenderingContext2D,
    poly: readonly Point2D[],
    offsetX = 0,
    offsetY = 0,
  ): void {
    if (poly.length < 3) {
      return;
    }
    const vp = this.viewport;
    ctx.beginPath();
    for (let i = 0; i < poly.length; i++) {
      const pt = worldToScreen(vp, poly[i][0], poly[i][1]);
      if (i === 0) {
        ctx.moveTo(pt.x + offsetX, pt.y + offsetY);
      } else {
        ctx.lineTo(pt.x + offsetX, pt.y + offsetY);
      }
    }
    ctx.closePath();
  }

  private getOrganicRegionSlices(regionId: RegionId): OrganicRegionSlice[] {
    const cached = this.organicContinentCache.get(regionId);
    if (cached) {
      return cached;
    }
    const continent = getRegionContinent(regionId);
    const built = buildOrganicContinentSlices(continent.slices, continent.regionSeed);
    this.organicContinentCache.set(regionId, built);
    return built;
  }

  private computeHubTransform(slices: readonly OrganicRegionSlice[]): {
    hubVp: ViewportTransform;
    srcBounds: PolygonBounds;
    dstBounds: PolygonBounds;
  } {
    const viewW = this.viewport.viewW;
    const viewH = this.viewport.viewH;
    const topPad = Math.max(70, viewH * 0.1);
    const bottomPad = viewH < 640 ? 172 : Math.max(216, viewH * 0.27);
    const sidePad = Math.max(20, viewW * 0.05);
    const availW = Math.max(120, viewW - sidePad * 2);
    const availH = Math.max(120, viewH - topPad - bottomPad);
    const targetAspect = Math.max(0.82, Math.min(1.28, availW / availH));

    let playW = availW;
    let playH = playW / targetAspect;
    if (playH > availH) {
      playH = availH;
      playW = playH * targetAspect;
    }

    const hubVp: ViewportTransform = {
      viewW,
      viewH,
      originX: sidePad + (availW - playW) * 0.5,
      originY: topPad + (availH - playH) * 0.5,
      playW,
      playH,
      unitScale: Math.min(playW, playH) / 1000,
    };

    const allPolys = slices.flatMap((s) => [s.macroPolygon, ...s.extraPolygons]);
    const srcBounds = getPolygonsBounds(allPolys);
    const dstBounds: PolygonBounds = {
      minX: 0.04,
      minY: 0.04,
      maxX: 0.96,
      maxY: 0.96,
      width: 0.92,
      height: 0.92,
      cx: 0.5,
      cy: 0.5,
    };

    return { hubVp, srcBounds, dstBounds };
  }

  public renderContinentHub(upcomingLevel: LevelConfig, dt: number): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    this.animTime += safeDt;
    this.resize();

    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const viewW = this.viewport.viewW;
    const viewH = this.viewport.viewH;
    ctx.fillStyle = SEA_BG;
    ctx.fillRect(0, 0, viewW, viewH);

    const slices = this.getOrganicRegionSlices(upcomingLevel.regionId);
    const { hubVp, srcBounds, dstBounds } = this.computeHubTransform(slices);

    const traceHubPoly = (poly: readonly Point2D[], ox = 0, oy = 0): void => {
      if (poly.length < 3) return;
      ctx.beginPath();
      for (let i = 0; i < poly.length; i++) {
        const mapped = transformPointBetweenBounds(poly[i], srcBounds, dstBounds);
        const pt = worldToScreen(hubVp, mapped[0], mapped[1]);
        if (i === 0) ctx.moveTo(pt.x + ox, pt.y + oy);
        else ctx.lineTo(pt.x + ox, pt.y + oy);
      }
      ctx.closePath();
    };

    // 1. Soft continental sea shadow
    ctx.save();
    for (const slice of slices) {
      for (const poly of [slice.macroPolygon, ...slice.extraPolygons]) {
        traceHubPoly(poly, 0, 7);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.11)';
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Render conquered (Blue), active next (highlighted Blue), and upcoming (Gray) organic slices
    let activeCenter: { x: number; y: number } | null = null;
    for (const slice of slices) {
      const isConquered = slice.levelId < upcomingLevel.id;
      const isActive = slice.levelId === upcomingLevel.id;
      const fill = isConquered ? '#60A5FA' : isActive ? '#93C5FD' : '#B8C4CE';
      const stroke = isActive ? '#1D4ED8' : '#FFFFFF';
      const lineWidth = isActive ? 3 : 2.4;

      for (const poly of [slice.macroPolygon, ...slice.extraPolygons]) {
        traceHubPoly(poly);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }

      if (isActive) {
        const b = getPolygonsBounds([slice.macroPolygon]);
        const mapped = transformPointBetweenBounds([b.cx, b.cy], srcBounds, dstBounds);
        activeCenter = worldToScreen(hubVp, mapped[0], mapped[1]);
      }
    }

    // 3. Pulsing pin marker on the upcoming stage slice
    if (activeCenter) {
      const pulse = 1 + Math.sin(this.animTime * 4.5) * 0.16;
      const pinR = Math.max(11, Math.min(16, hubVp.unitScale * 26));

      ctx.save();
      ctx.beginPath();
      ctx.arc(activeCenter.x, activeCenter.y, pinR * 1.65 * pulse, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(29, 78, 216, 0.22)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(activeCenter.x, activeCenter.y, pinR, 0, Math.PI * 2);
      ctx.fillStyle = '#1D4ED8';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawMacroContinentBackground(ctx: CanvasRenderingContext2D, sim: Simulation): void {
    const slices = this.getOrganicRegionSlices(sim.level.regionId);
    const activeSlice = slices.find((s) => s.levelId === sim.level.id);
    if (!activeSlice) {
      return;
    }

    const srcBounds = getPolygonsBounds([activeSlice.macroPolygon, ...activeSlice.extraPolygons]);
    const dstBounds = getPolygonsBounds(sim.level.landmasses);

    ctx.save();
    for (const slice of slices) {
      if (slice.levelId === sim.level.id) {
        continue;
      }

      const isConquered = slice.levelId < sim.level.id;
      const fill = isConquered ? 'rgba(96, 165, 250, 0.52)' : 'rgba(148, 163, 184, 0.45)';
      const stroke = isConquered ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 255, 255, 0.65)';

      const polys = [slice.macroPolygon, ...slice.extraPolygons];
      for (const poly of polys) {
        const mapped = poly.map((pt) => transformPointBetweenBounds(pt, srcBounds, dstBounds));
        this.tracePolygon(ctx, mapped, 0, 5);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.06)';
        ctx.fill();

        this.tracePolygon(ctx, mapped);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = stroke;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawContinents(ctx: CanvasRenderingContext2D, sim: Simulation): void {
    const landmasses = sim.level.landmasses;
    const vp = this.viewport;
    const maxWashR = Math.max(vp.playW, vp.playH) * 0.45;

    for (let mIdx = 0; mIdx < landmasses.length; mIdx++) {
      const landmass = landmasses[mIdx];
      const members = sim.islands.filter((isl) => isl.landmassIndex === mIdx);

      // 1. Soft outer coastline drop shadow separating active map from macro-slices
      ctx.save();
      this.tracePolygon(ctx, landmass, 0, 10);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
      ctx.fill();
      this.tracePolygon(ctx, landmass, 0, 5);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
      ctx.fill();
      ctx.restore();

      // 2. Clip inside landmass coastline & draw interlocking Voronoi provinces
      ctx.save();
      this.tracePolygon(ctx, landmass);
      ctx.clip();

      for (const island of members) {
        if (island.polygon.length < 3) {
          continue;
        }
        const pal = PALETTES[island.faction];

        if (island.captureAnim > 0) {
          const prevPal = PALETTES[island.previousFaction];
          this.tracePolygon(ctx, island.polygon);
          ctx.fillStyle = prevPal.fill;
          ctx.fill();

          const pinPos = worldToScreen(vp, island.nx, island.ny);
          const progress = 1 - island.captureAnim;
          const washR = Math.max(1, progress * maxWashR);

          ctx.save();
          this.tracePolygon(ctx, island.polygon);
          ctx.clip();
          ctx.beginPath();
          ctx.arc(pinPos.x, pinPos.y, washR, 0, Math.PI * 2);
          ctx.fillStyle = pal.fill;
          ctx.fill();
          ctx.restore();
        } else {
          this.tracePolygon(ctx, island.polygon);
          ctx.fillStyle = pal.fill;
          ctx.fill();
        }

        // 0.25s capture-ripple pulse radiating across captured polygon
        if (island.captureRipple > 0) {
          const rp = 1 - island.captureRipple / 0.25;
          const pinPos = worldToScreen(vp, island.nx, island.ny);
          const rippleR = Math.max(6, rp * maxWashR * 0.68);
          const alpha = (1 - rp) * 0.78;

          ctx.save();
          this.tracePolygon(ctx, island.polygon);
          ctx.clip();
          ctx.beginPath();
          ctx.arc(pinPos.x, pinPos.y, rippleR, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(2, 5.5 * (1 - rp * 0.45));
          ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.stroke();
          ctx.restore();
        }

        // Internal province white border
        this.tracePolygon(ctx, island.polygon);
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }

      ctx.restore();

      // 3. Outer crisp white coastline border
      ctx.save();
      this.tracePolygon(ctx, landmass);
      ctx.lineWidth = 2.8;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawTerritoryPin(
    ctx: CanvasRenderingContext2D,
    island: Island,
    drag: DragState,
    elapsedTime: number,
  ): void {
    const vp = this.viewport;
    const pos = worldToScreen(vp, island.nx, island.ny);
    const pal = PALETTES[island.faction];

    const basePinR = Math.max(11, Math.min(16, vp.unitScale * 22));
    const popScale =
      1 +
      Math.sin(island.captureAnim * Math.PI) * 0.14 +
      Math.sin(island.hitAnim * Math.PI) * 0.05 -
      Math.sin(island.sendAnim * Math.PI) * 0.07;
    const pinR = basePinR * popScale;

    const isSelected = drag.active && drag.selectedSourceIds.includes(island.id);
    const isHoveredTarget = drag.active && drag.hoveredTargetId === island.id;

    ctx.save();

    // 0.5–1.0s Spawn Focus Flash at match start on player's starting territory
    if (island.faction === 'player' && elapsedTime < 1.0) {
      const p = elapsedTime / 1.0;
      const alpha = (1 - p) * 0.92;
      const ringR = pinR * (2.6 - p * 1.25);

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ringR, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = `rgba(15, 23, 42, ${alpha.toFixed(3)})`;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ringR + 4, 0, Math.PI * 2);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
      ctx.stroke();
    }

    // Selection or Target Halo
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR * 1.48, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1D4ED8';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR * 1.68, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.stroke();
    } else if (isHoveredTarget) {
      const haloR = pinR * (1.58 + Math.sin(this.animTime * 9) * 0.08);
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR + 3, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1D4ED8';
      ctx.stroke();
    }

    // Peripheral Tactical Node Rings (Harbor dashed fast-lane, Fortress double-border, Citadel golden halo)
    if (island.type === 'citadel') {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR * 1.62, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.26)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR + 4.2, 0, Math.PI * 2);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#FACC15';
      ctx.stroke();
    } else if (island.type === 'harbor') {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR + 4.5, 0, Math.PI * 2);
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR + 4.5, 0, Math.PI * 2);
      ctx.setLineDash([4.5, 3.5]);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = island.faction === 'neutral' ? '#0284C7' : '#FFFFFF';
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (island.type === 'fortress') {
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR + 4.4, 0, Math.PI * 2);
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, pinR + 2.5, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#334155';
      ctx.stroke();
    }

    // Subtle pin shadow
    ctx.beginPath();
    ctx.arc(pos.x, pos.y + 2, pinR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fill();

    // Solid pin body (skinned for Player, clean circle for rivals/neutral)
    const skin: PinSkinId = island.faction === 'player' ? this.selectedSkin : 'classic';
    this.tracePinSkin(ctx, pos.x, pos.y, pinR, skin);
    ctx.fillStyle = pal.pin;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = pal.pinBorder;
    ctx.stroke();

    // Subtle regen arc for active non-neutral territories
    if (island.faction !== 'neutral' && island.troops < island.maxTroops && island.regenProgress > 0.03) {
      ctx.beginPath();
      ctx.arc(
        pos.x,
        pos.y,
        pinR + 3,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * island.regenProgress,
      );
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.stroke();
    }

    // Crisp special type icon pip (Fortress shield / Harbor anchor / Boss crown)
    if (island.type === 'citadel') {
      this.drawCrownPip(ctx, pos.x, pos.y - pinR - 5, Math.max(0.75, pinR / 14));
    } else if (island.type === 'fortress') {
      this.drawShieldPip(ctx, pos.x, pos.y, pinR * 0.48, island.faction === 'neutral' ? '#475569' : '#FFFFFF');
    } else if (island.type === 'harbor') {
      this.drawAnchorPip(ctx, pos.x, pos.y, pinR * 0.46, island.faction === 'neutral' ? '#0284C7' : '#FFFFFF');
    }

    // Bold high-contrast black number directly underneath pin
    const fontSize = Math.max(13, Math.round(basePinR * 1.12));
    const numY = pos.y + pinR + fontSize * 0.72;
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.strokeText(String(island.troops), pos.x, numY);
    ctx.fillStyle = '#0F172A';
    ctx.fillText(String(island.troops), pos.x, numY);

    ctx.restore();
  }

  private tracePinSkin(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    r: number,
    skin: PinSkinId,
  ): void {
    ctx.beginPath();
    if (skin === 'classic') {
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      return;
    }

    if (skin === 'shield') {
      const w = r * 0.94;
      const h = r * 1.05;
      ctx.moveTo(cx - w, cy - h * 0.75);
      ctx.quadraticCurveTo(cx, cy - h * 1.05, cx + w, cy - h * 0.75);
      ctx.lineTo(cx + w * 0.9, cy + h * 0.15);
      ctx.quadraticCurveTo(cx, cy + h * 1.05, cx, cy + h * 1.05);
      ctx.quadraticCurveTo(cx, cy + h * 1.05, cx - w * 0.9, cy + h * 0.15);
      ctx.closePath();
      return;
    }

    if (skin === 'hex') {
      const hr = r * 1.08;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = cx + Math.cos(a) * hr;
        const py = cy + Math.sin(a) * hr;
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      return;
    }

    // 'star'
    const outer = r * 1.18;
    const inner = r * 0.64;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? outer : inner;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
  }

  private drawShieldPip(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    s: number,
    color: string,
  ): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.85, cy - s * 0.75);
    ctx.lineTo(cx + s * 0.85, cy - s * 0.75);
    ctx.lineTo(cx + s * 0.85, cy + s * 0.1);
    ctx.lineTo(cx, cy + s * 1.0);
    ctx.lineTo(cx - s * 0.85, cy + s * 0.1);
    ctx.closePath();
    ctx.fill();
  }

  private drawAnchorPip(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    s: number,
    color: string,
  ): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, s * 0.28);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.85);
    ctx.lineTo(cx, cy + s * 0.8);
    ctx.moveTo(cx - s * 0.55, cy - s * 0.3);
    ctx.lineTo(cx + s * 0.55, cy - s * 0.3);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.1, s * 0.75, 0.25 * Math.PI, 0.75 * Math.PI);
    ctx.stroke();
  }

  private drawCrownPip(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-7, 3);
    ctx.lineTo(-8, -4);
    ctx.lineTo(-3, 0);
    ctx.lineTo(0, -6);
    ctx.lineTo(3, 0);
    ctx.lineTo(8, -4);
    ctx.lineTo(7, 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawTroopUnit(ctx: CanvasRenderingContext2D, unit: TroopUnit): void {
    const vp = this.viewport;
    const pos = worldToScreen(vp, unit.nx, unit.ny);
    const pal = PALETTES[unit.faction];
    const r = Math.max(5.2, vp.unitScale * 8.4);
    const bob = Math.sin(this.animTime * 9.5 + unit.bobPhase) * 1.15;
    const drawY = pos.y + bob;

    ctx.save();
    // Soft grounded pawn shadow
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + r * 0.55 + 1.5, r * 0.86, r * 0.48, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fill();

    // Warm rounded pawn body
    ctx.beginPath();
    ctx.arc(pos.x, drawY, r, 0, Math.PI * 2);
    ctx.fillStyle = pal.unitFill;
    ctx.fill();

    ctx.lineWidth = 1.8;
    ctx.strokeStyle = unit.isFast ? '#FEF08A' : '#FFFFFF';
    ctx.stroke();

    // Subtle top-left gloss highlight for tactile board-game feel
    ctx.beginPath();
    ctx.arc(pos.x - r * 0.28, drawY - r * 0.28, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.44)';
    ctx.fill();
    ctx.restore();
  }

  private drawDragOverlay(ctx: CanvasRenderingContext2D, sim: Simulation, drag: DragState): void {
    const vp = this.viewport;
    let endX = drag.cursorX;
    let endY = drag.cursorY;
    let hasValidTarget = false;
    const targetIsland = drag.hoveredTargetId ? sim.getIsland(drag.hoveredTargetId) : undefined;

    if (targetIsland) {
      const targetPos = worldToScreen(vp, targetIsland.nx, targetIsland.ny);
      endX = targetPos.x;
      endY = targetPos.y;
      hasValidTarget = true;
    }

    const drawSeaArc = (
      sx: number,
      sy: number,
      ex: number,
      ey: number,
      vivid: boolean,
    ): { ctrlX: number; ctrlY: number } => {
      const dx = ex - sx;
      const dy = ey - sy;
      const len = Math.hypot(dx, dy);
      const midX = (sx + ex) * 0.5;
      const midY = (sy + ey) * 0.5;
      const nx = len > 1 ? -dy / len : 0;
      const ny = len > 1 ? dx / len : 0;
      const arcLift = Math.min(44, Math.max(16, len * 0.2));
      const ctrlX = midX + nx * (ny > 0 ? -arcLift : arcLift);
      const ctrlY = midY + ny * (ny > 0 ? -arcLift : arcLift);

      ctx.save();
      ctx.setLineDash(vivid ? [9, 6] : [7, 7]);
      ctx.lineDashOffset = -this.animTime * 34;
      ctx.lineCap = 'round';

      if (vivid) {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(ctrlX, ctrlY, ex, ey);
      ctx.lineWidth = vivid ? 4 : 2.5;
      ctx.strokeStyle = vivid ? '#0284C7' : 'rgba(2, 132, 199, 0.36)';
      ctx.stroke();
      ctx.restore();

      return { ctrlX, ctrlY };
    };

    ctx.save();

    // Subtle dashed sea-lane guide arc to offshore harbors ONLY while actively dragging
    const primarySource = sim.getIsland(drag.selectedSourceIds[0]);
    if (primarySource) {
      const pStart = worldToScreen(vp, primarySource.nx, primarySource.ny);
      for (const isl of sim.islands) {
        if (
          isl.landmassIndex > 0 &&
          isl.type === 'harbor' &&
          isl.landmassIndex !== primarySource.landmassIndex &&
          isl.id !== drag.hoveredTargetId
        ) {
          const hPos = worldToScreen(vp, isl.nx, isl.ny);
          drawSeaArc(pStart.x, pStart.y, hPos.x, hPos.y, false);
        }
      }
    }

    for (const sourceId of drag.selectedSourceIds) {
      if (sourceId === drag.hoveredTargetId) {
        continue;
      }
      const source = sim.getIsland(sourceId);
      if (!source) {
        continue;
      }
      const start = worldToScreen(vp, source.nx, source.ny);
      const dx = endX - start.x;
      const dy = endY - start.y;
      const len = Math.hypot(dx, dy);
      if (len < 10) {
        continue;
      }

      const isCrossWaterHarbor = Boolean(
        targetIsland &&
          targetIsland.landmassIndex !== source.landmassIndex &&
          (targetIsland.landmassIndex > 0 || source.landmassIndex > 0),
      );

      let angle = Math.atan2(dy, dx);
      if (isCrossWaterHarbor) {
        const { ctrlX, ctrlY } = drawSeaArc(start.x, start.y, endX, endY, true);
        angle = Math.atan2(endY - ctrlY, endX - ctrlX);
      } else {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(endX, endY);
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.strokeStyle = hasValidTarget ? 'rgba(29, 78, 216, 0.52)' : 'rgba(59, 130, 246, 0.36)';
        ctx.stroke();
      }

      const headLen = 13;
      const tipX = hasValidTarget ? endX - Math.cos(angle) * 18 : endX;
      const tipY = hasValidTarget ? endY - Math.sin(angle) * 18 : endY;

      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(
        tipX - headLen * Math.cos(angle - Math.PI / 6),
        tipY - headLen * Math.sin(angle - Math.PI / 6),
      );
      ctx.lineTo(
        tipX - headLen * Math.cos(angle + Math.PI / 6),
        tipY - headLen * Math.sin(angle + Math.PI / 6),
      );
      ctx.closePath();
      ctx.fillStyle = isCrossWaterHarbor ? '#0284C7' : 'rgba(29, 78, 216, 0.85)';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawOnboardingHint(ctx: CanvasRenderingContext2D, sim: Simulation): void {
    const startIsland = sim.islands.find((isl) => isl.faction === 'player');
    const targetId = sim.level.onboardingTargetId;
    const targetIsland = targetId ? sim.getIsland(targetId) : undefined;
    if (!startIsland || !targetIsland) {
      return;
    }

    const vp = this.viewport;
    const p1 = worldToScreen(vp, startIsland.nx, startIsland.ny);
    const p2 = worldToScreen(vp, targetIsland.nx, targetIsland.ny);

    const cycle = (this.animTime * 0.62) % 1;
    const ease = cycle < 0.8 ? cycle / 0.8 : 1;
    const smoothT = ease * ease * (3 - 2 * ease);
    const alpha = cycle < 0.8 ? Math.sin(ease * Math.PI) : 0;

    const curX = p1.x + (p2.x - p1.x) * smoothT;
    const curY = p1.y + (p2.y - p1.y) * smoothT;

    ctx.save();
    // Pulsing target halo around the 4-troop Neutral pin
    const pulseR = 17 + Math.sin(this.animTime * 5) * 2.5;
    ctx.beginPath();
    ctx.arc(p2.x, p2.y, pulseR, 0, Math.PI * 2);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.45)';
    ctx.stroke();

    // Soft dashed path
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.setLineDash([6, 8]);
    ctx.lineDashOffset = -this.animTime * 20;
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(29, 78, 216, 0.42)';
    ctx.stroke();
    ctx.setLineDash([]);

    // Animated floating pointer/arrow ghost
    ctx.globalAlpha = Math.max(0.25, alpha);
    ctx.translate(curX, curY);

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 20);
    ctx.lineTo(5, 15.5);
    ctx.lineTo(9.5, 23);
    ctx.lineTo(12.5, 21.5);
    ctx.lineTo(8, 14);
    ctx.lineTo(14.5, 13.5);
    ctx.closePath();

    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1D4ED8';
    ctx.stroke();
    ctx.restore();
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D): void {
    const vp = this.viewport;
    ctx.save();
    for (const ring of this.shockwaves) {
      const progress = 1 - ring.life / ring.maxLife;
      const pos = worldToScreen(vp, ring.nx, ring.ny);
      const r = ring.baseRadius * vp.playW * (1 + progress * 1.4);
      ctx.globalAlpha = (1 - progress) * 0.78;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.lineWidth = 3 * (1 - progress * 0.5);
      ctx.strokeStyle = ring.color;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    const vp = this.viewport;
    ctx.save();
    for (const p of this.particles) {
      const pos = worldToScreen(vp, p.nx, p.ny);
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
