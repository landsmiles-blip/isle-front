import type { Faction, SimEvent } from '../game/types';

const WOODY_PENTATONIC = [
  329.63, // E4
  392.0, // G4
  440.0, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
];

/**
 * Zero-music ASMR procedural Web Audio SFX engine.
 * Routes warm sine plucks through a 1150 Hz low-pass BiquadFilter for a soft,
 * woody/liquid marimba feel without harsh high-frequency chiptune harmonics.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private userMuted: boolean;
  private platformMuted = false;
  private suspended = false;
  private lastLaunchTime = 0;
  private lastImpactTime = 0;
  private lastClashTime = 0;
  private lastCoinTime = 0;
  private impactStep = 0;

  constructor(initialMuted = false) {
    this.userMuted = initialMuted;
  }

  public isMuted(): boolean {
    return this.userMuted || this.platformMuted;
  }

  public isUserMuted(): boolean {
    return this.userMuted;
  }

  public setMuted(muted: boolean): void {
    this.userMuted = muted;
  }

  public setPlatformMuted(muted: boolean): void {
    this.platformMuted = muted;
    this.syncAudioContextPower();
  }

  public setSuspended(suspended: boolean): void {
    this.suspended = suspended;
    this.syncAudioContextPower();
  }

  public toggleMute(): boolean {
    this.userMuted = !this.userMuted;
    if (!this.isMuted()) {
      this.unlock();
    }
    this.syncAudioContextPower();
    return this.isMuted();
  }

  private syncAudioContextPower(): void {
    if (!this.ctx) {
      return;
    }
    try {
      if (this.suspended || this.isMuted()) {
        if (this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      } else if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore AudioContext state errors.
    }
  }

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.filterNode = this.ctx.createBiquadFilter();
          this.filterNode.type = 'lowpass';
          this.filterNode.frequency.value = 1150;
          this.filterNode.Q.value = 0.7;

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = 0.85;

          this.filterNode.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);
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
        this.playLowThump(0.038);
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
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const now = performance.now();
    if (now - this.lastLaunchTime < 95) {
      return;
    }
    this.lastLaunchTime = now;

    const { ctx, dest } = out;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.065);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.05, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playMarimbaBloop(): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const now = performance.now();
    if (now - this.lastImpactTime < 75) {
      return;
    }
    if (now - this.lastImpactTime > 720) {
      this.impactStep = 0;
    }
    this.lastImpactTime = now;

    const freq = WOODY_PENTATONIC[this.impactStep % WOODY_PENTATONIC.length];
    this.impactStep = (this.impactStep + 1) % WOODY_PENTATONIC.length;

    const { ctx, dest } = out;
    this.playLiquidPluck(ctx, dest, freq, ctx.currentTime, 0.095, 0.048);
  }

  public playLowThump(peakGain = 0.045): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const now = performance.now();
    if (now - this.lastClashTime < 90) {
      return;
    }
    this.lastClashTime = now;

    const { ctx, dest } = out;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(58, t + 0.07);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(peakGain, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playCapture(newFaction: Faction, previousFaction: Faction): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const { ctx, dest } = out;
    const t = ctx.currentTime;

    if (newFaction === 'player') {
      const baseIdx = Math.min(WOODY_PENTATONIC.length - 4, this.impactStep % 4);
      const root = WOODY_PENTATONIC[baseIdx];
      const fifth = WOODY_PENTATONIC[baseIdx + 3];
      this.playLiquidPluck(ctx, dest, root, t, 0.14, 0.06);
      this.playLiquidPluck(ctx, dest, fifth, t + 0.055, 0.18, 0.06);
      return;
    }

    if (previousFaction === 'player') {
      this.playLowThump(0.06);
      return;
    }

    this.playLiquidPluck(ctx, dest, 329.63, t, 0.085, 0.025);
  }

  public playCoinTick(step = 0): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const now = performance.now();
    if (now - this.lastCoinTime < 52) {
      return;
    }
    this.lastCoinTime = now;

    const { ctx, dest } = out;
    const freq = Math.min(880, 523.25 + step * 24);
    this.playLiquidPluck(ctx, dest, freq, ctx.currentTime, 0.075, 0.042);
  }

  public playUpgrade(): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const { ctx, dest } = out;
    const t = ctx.currentTime;
    const notes = [392.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      this.playLiquidPluck(ctx, dest, freq, t + idx * 0.06, 0.15, 0.055);
    });
  }

  public playGiftClaim(): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const { ctx, dest } = out;
    const t = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      this.playLiquidPluck(ctx, dest, freq, t + idx * 0.07, 0.18, 0.06);
    });
  }

  public playVictory(): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const { ctx, dest } = out;
    const t = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      this.playLiquidPluck(ctx, dest, freq, t + idx * 0.09, idx === 3 ? 0.32 : 0.17, 0.06);
    });
  }

  public playDefeat(): void {
    const out = this.getReadyChain();
    if (!out) {
      return;
    }
    const { ctx, dest } = out;
    const t = ctx.currentTime;
    const notes = [349.23, 311.13, 261.63];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, dest, freq, t + idx * 0.13, 0.22, 0.046);
    });
  }

  private playLiquidPluck(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.88, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.022);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  private getReadyChain(): { ctx: AudioContext; dest: AudioNode } | null {
    if (this.isMuted() || this.suspended || !this.ctx || !this.filterNode) {
      return null;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return { ctx: this.ctx, dest: this.filterNode };
  }
}
