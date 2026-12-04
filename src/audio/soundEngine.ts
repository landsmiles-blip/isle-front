import type { Faction, SimEvent } from '../game/types';

const PENTATONIC_SCALE = [
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  1046.5, // C6
  1174.66, // D6
  1318.51, // E6
];

/**
 * Zero-music ASMR procedural Web Audio SFX engine.
 * Synthesizes soft ascending marimba/water-drop bloops, muted low thumps,
 * and gentle coin chimes without any external audio assets.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private lastLaunchTime = 0;
  private lastImpactTime = 0;
  private lastClashTime = 0;
  private lastCoinTime = 0;
  private impactStep = 0;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.unlock();
    }
    return this.muted;
  }

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore if AudioContext is unavailable or blocked.
    }
  }

  public handleEvents(events: readonly SimEvent[]): void {
    for (const evt of events) {
      if (evt.type === 'launch') {
        if (evt.faction === 'player') {
          this.playLaunch();
        }
      } else if (evt.type === 'impact') {
        if (evt.faction === 'player') {
          this.playMarimbaBloop();
        }
      } else if (evt.type === 'clash') {
        this.playLowThump(0.042);
      } else if (evt.type === 'capture') {
        this.playCapture(evt.newFaction, evt.previousFaction);
      } else if (evt.type === 'gameOver') {
        if (evt.outcome === 'victory') {
          this.playVictory();
        } else {
          this.playDefeat();
        }
      }
    }
  }

  public playLaunch(): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const now = performance.now();
    if (now - this.lastLaunchTime < 90) {
      return;
    }
    this.lastLaunchTime = now;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(490, t + 0.075);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.055, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.085);
  }

  public playMarimbaBloop(): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const now = performance.now();
    if (now - this.lastImpactTime < 60) {
      return;
    }
    if (now - this.lastImpactTime > 700) {
      this.impactStep = 0;
    }
    this.lastImpactTime = now;

    const freq = PENTATONIC_SCALE[this.impactStep % PENTATONIC_SCALE.length];
    this.impactStep = (this.impactStep + 1) % PENTATONIC_SCALE.length;

    const t = ctx.currentTime;
    this.playWaterDropNote(ctx, freq, t, 0.1, 0.05);
  }

  public playLowThump(peakGain = 0.055): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const now = performance.now();
    if (now - this.lastClashTime < 85) {
      return;
    }
    this.lastClashTime = now;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(64, t + 0.085);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  public playCapture(newFaction: Faction, previousFaction: Faction): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const t = ctx.currentTime;

    if (newFaction === 'player') {
      const baseIdx = Math.min(PENTATONIC_SCALE.length - 3, this.impactStep % 5);
      this.playWaterDropNote(ctx, PENTATONIC_SCALE[baseIdx], t, 0.14, 0.065);
      this.playWaterDropNote(ctx, PENTATONIC_SCALE[baseIdx + 2], t + 0.05, 0.18, 0.065);
      return;
    }

    if (previousFaction === 'player') {
      this.playLowThump(0.07);
      return;
    }

    this.playWaterDropNote(ctx, 440, t, 0.09, 0.028);
  }

  public playCoinTick(step = 0): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const now = performance.now();
    if (now - this.lastCoinTime < 45) {
      return;
    }
    this.lastCoinTime = now;

    const t = ctx.currentTime;
    const freq = Math.min(1480, 880 + step * 35);
    this.playTone(ctx, freq, 'sine', t, 0.065, 0.045);
  }

  public playUpgrade(): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      this.playWaterDropNote(ctx, freq, t + idx * 0.055, 0.14, 0.06);
    });
  }

  public playGiftClaim(): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playWaterDropNote(ctx, freq, t + idx * 0.065, 0.18, 0.065);
    });
  }

  public playVictory(): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playWaterDropNote(ctx, freq, t + idx * 0.085, idx === 3 ? 0.34 : 0.16, 0.065);
    });
  }

  public playDefeat(): void {
    const ctx = this.getReadyContext();
    if (!ctx) {
      return;
    }
    const t = ctx.currentTime;
    const notes = [392.0, 349.23, 293.66];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, freq, 'sine', t + idx * 0.12, 0.22, 0.05);
    });
  }

  private playWaterDropNote(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    // Soft sine fundamental
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.96, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.018);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);

    // Subtle 2x triangle shimmer
    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);
    overGain.gain.setValueAtTime(0.001, startTime);
    overGain.gain.linearRampToValueAtTime(peakGain * 0.22, startTime + 0.006);
    overGain.gain.exponentialRampToValueAtTime(0.001, startTime + duration * 0.55);

    overtone.connect(overGain);
    overGain.connect(ctx.destination);
    overtone.start(startTime);
    overtone.stop(startTime + duration * 0.6);
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted || !this.ctx) {
      return null;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }
}
