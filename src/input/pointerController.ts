import { pointInPolygon } from '../game/geometry';
import {
  screenToWorld,
  worldToScreen,
  type DragState,
  type Island,
  type Point2D,
  type ViewportTransform,
} from '../game/types';

export interface PointerControllerOptions {
  canvas: HTMLCanvasElement;
  getViewport: () => ViewportTransform;
  getIslands: () => readonly Island[];
  getLandmasses: () => readonly (readonly Point2D[])[];
  isPlaying: () => boolean;
  onDispatch: (sourceIds: string[], targetId: string) => void;
}

/**
 * Unified Pointer Events controller supporting mouse + touch drag, chain-drag,
 * and both pin-proximity and Voronoi province polygon hit-testing.
 */
export class PointerController {
  private readonly canvas: HTMLCanvasElement;
  private readonly getViewport: () => ViewportTransform;
  private readonly getIslands: () => readonly Island[];
  private readonly getLandmasses: () => readonly (readonly Point2D[])[];
  private readonly isPlaying: () => boolean;
  private readonly onDispatch: (sourceIds: string[], targetId: string) => void;

  private dragState: DragState = {
    active: false,
    pointerId: null,
    selectedSourceIds: [],
    cursorX: 0,
    cursorY: 0,
    hoveredTargetId: null,
  };

  constructor(options: PointerControllerOptions) {
    this.canvas = options.canvas;
    this.getViewport = options.getViewport;
    this.getIslands = options.getIslands;
    this.getLandmasses = options.getLandmasses;
    this.isPlaying = options.isPlaying;
    this.onDispatch = options.onDispatch;

    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.addEventListener('lostpointercapture', this.handlePointerCancel);
  }

  public getDragState(): DragState {
    return this.dragState;
  }

  public reset(): void {
    this.dragState.active = false;
    this.dragState.pointerId = null;
    this.dragState.selectedSourceIds = [];
    this.dragState.hoveredTargetId = null;
  }

  public destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    this.canvas.removeEventListener('lostpointercapture', this.handlePointerCancel);
  }

  private getCanvasPoint(e: PointerEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  private hitTestIsland(x: number, y: number): Island | null {
    const vp = this.getViewport();
    const islands = this.getIslands();
    const landmasses = this.getLandmasses();

    // 1. Direct pin proximity check
    const pinR = Math.max(11, Math.min(16, vp.unitScale * 22));
    const pinHitR = Math.max(26, pinR * 2.3);
    const pinHitRSq = pinHitR * pinHitR;

    let bestPin: Island | null = null;
    let bestDistSq = Infinity;

    for (const island of islands) {
      const pos = worldToScreen(vp, island.nx, island.ny);
      const dx = x - pos.x;
      const dy = y - pos.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= pinHitRSq && distSq < bestDistSq) {
        bestDistSq = distSq;
        bestPin = island;
      }
    }

    if (bestPin) {
      return bestPin;
    }

    // 2. Voronoi province polygon check inside owning landmass
    const worldPt = screenToWorld(vp, x, y);
    for (const island of islands) {
      const landmass = landmasses[island.landmassIndex];
      if (!landmass || !pointInPolygon(worldPt.nx, worldPt.ny, landmass)) {
        continue;
      }
      if (pointInPolygon(worldPt.nx, worldPt.ny, island.polygon)) {
        return island;
      }
    }

    return null;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (!this.isPlaying() || e.button > 0) {
      return;
    }

    const pt = this.getCanvasPoint(e);
    const hit = this.hitTestIsland(pt.x, pt.y);
    if (!hit || hit.faction !== 'player') {
      return;
    }

    this.dragState.active = true;
    this.dragState.pointerId = e.pointerId;
    this.dragState.selectedSourceIds = [hit.id];
    this.dragState.cursorX = pt.x;
    this.dragState.cursorY = pt.y;
    this.dragState.hoveredTargetId = null;

    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events in automated tests may not have an active pointerId.
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.dragState.active || this.dragState.pointerId !== e.pointerId) {
      return;
    }

    if (!this.isPlaying()) {
      this.reset();
      return;
    }

    const pt = this.getCanvasPoint(e);
    this.dragState.cursorX = pt.x;
    this.dragState.cursorY = pt.y;

    const hit = this.hitTestIsland(pt.x, pt.y);
    if (!hit) {
      this.dragState.hoveredTargetId = null;
      return;
    }

    if (hit.faction === 'player' && !this.dragState.selectedSourceIds.includes(hit.id)) {
      this.dragState.selectedSourceIds.push(hit.id);
    }

    const hasOtherSource = this.dragState.selectedSourceIds.some((id) => id !== hit.id);
    this.dragState.hoveredTargetId = hit.faction !== 'player' || hasOtherSource ? hit.id : null;
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.dragState.active || this.dragState.pointerId !== e.pointerId) {
      return;
    }

    const pt = this.getCanvasPoint(e);
    this.dragState.cursorX = pt.x;
    this.dragState.cursorY = pt.y;

    const finalHit = this.hitTestIsland(pt.x, pt.y);
    const targetId = finalHit ? finalHit.id : this.dragState.hoveredTargetId;

    if (this.isPlaying() && targetId) {
      const validSources = this.dragState.selectedSourceIds.filter((id) => id !== targetId);
      if (validSources.length > 0) {
        this.onDispatch(validSources, targetId);
      }
    }

    this.releaseCapture(e.pointerId);
    this.reset();
  };

  private handlePointerCancel = (e: PointerEvent): void => {
    if (!this.dragState.active || this.dragState.pointerId !== e.pointerId) {
      return;
    }
    this.releaseCapture(e.pointerId);
    this.reset();
  };

  private releaseCapture(pointerId: number): void {
    try {
      if (this.canvas.hasPointerCapture(pointerId)) {
        this.canvas.releasePointerCapture(pointerId);
      }
    } catch {
      // Safe no-op for synthetic events.
    }
  }
}
