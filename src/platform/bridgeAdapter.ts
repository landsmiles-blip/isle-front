export interface BridgeDebugState {
  initialized: boolean;
  connected: boolean;
  platformId: string;
  language: string;
  isAudioEnabled: boolean;
  isPaused: boolean;
  gameReadySent: boolean;
  gameplayActive: boolean;
  isInterstitialSupported: boolean;
  isRewardedSupported: boolean;
  sentMessages: string[];
}

export interface BridgeAdapterCallbacks {
  onAudioStateChange: (enabled: boolean) => void;
  onPauseStateChange: (paused: boolean) => void;
}

interface RawPlatformLike {
  id?: string;
  language?: string;
  isAudioEnabled?: boolean;
  isPaused?: boolean;
  sendMessage?: (message: string, options?: Record<string, unknown>) => Promise<unknown>;
  on?: (event: string, listener: (arg?: unknown) => void) => void;
}

interface RawStorageLike {
  get?: (key: string) => Promise<unknown>;
  set?: (key: string, value: unknown) => Promise<unknown>;
}

interface RawAdvertisementLike {
  isInterstitialSupported?: boolean;
  isRewardedSupported?: boolean;
  showInterstitial?: (placement?: string) => unknown;
  showRewarded?: (placement?: string) => unknown;
}

interface RawBridgeLike {
  isInitialized?: boolean;
  initialize?: (options?: Record<string, unknown>) => Promise<unknown>;
  on?: (event: string, listener: (arg?: unknown) => void) => void;
  platform?: RawPlatformLike;
  storage?: RawStorageLike;
  advertisement?: RawAdvertisementLike;
}

const EVENT_AUDIO_STATE_CHANGED = 'audio_state_changed';
const EVENT_PAUSE_STATE_CHANGED = 'pause_state_changed';
const EVENT_VISIBILITY_STATE_CHANGED = 'visibility_state_changed';

function resolveGlobalBridge(): RawBridgeLike | null {
  try {
    const win = window as unknown as {
      __ISLEFRONT_DISABLE_BRIDGE__?: boolean;
      bridge?: RawBridgeLike;
      playgamaBridge?: RawBridgeLike;
    };
    if (win.__ISLEFRONT_DISABLE_BRIDGE__) {
      return null;
    }
    return win.bridge ?? win.playgamaBridge ?? null;
  } catch {
    return null;
  }
}

/**
 * Fault-tolerant Playgama Bridge SDK v2 wrapper.
 * Works cleanly inside YouTube Playables / Playgama Sandbox and falls back
 * gracefully when running standalone or without `window.bridge`.
 */
export class BridgeAdapter {
  private bridge: RawBridgeLike | null = null;
  private initialized = false;
  private connected = false;
  private platformId = 'standalone';
  private language = 'en';
  private audioEnabled = true;
  private paused = false;
  private gameReadySent = false;
  private gameplayActive = false;
  private readonly sentMessages: string[] = [];
  private callbacks: BridgeAdapterCallbacks | null = null;
  private subscriptionsAttached = false;

  public async initialize(
    callbacks: BridgeAdapterCallbacks,
    timeoutMs = 4000,
  ): Promise<void> {
    this.callbacks = callbacks;
    this.bridge = resolveGlobalBridge();
    this.attachVisibilityFallbacks();

    if (!this.bridge || typeof this.bridge.initialize !== 'function') {
      this.initialized = true;
      this.connected = false;
      this.syncLanguageFromNavigator();
      return;
    }

    try {
      if (!this.bridge.isInitialized) {
        await Promise.race([
          this.bridge.initialize(),
          new Promise<void>((resolve) => {
            window.setTimeout(resolve, timeoutMs);
          }),
        ]);
      }

      if (this.bridge.isInitialized === false) {
        this.connected = false;
        this.syncLanguageFromNavigator();
      } else {
        const platform = this.bridge.platform;
        this.connected = Boolean(platform);
        if (platform) {
          if (typeof platform.id === 'string' && platform.id.length > 0) {
            this.platformId = platform.id;
          }
          if (typeof platform.language === 'string' && platform.language.length > 0) {
            this.language = platform.language;
          } else {
            this.syncLanguageFromNavigator();
          }
          if (typeof platform.isAudioEnabled === 'boolean') {
            this.audioEnabled = platform.isAudioEnabled;
          }
          if (typeof platform.isPaused === 'boolean') {
            this.paused = platform.isPaused;
          }
        } else {
          this.syncLanguageFromNavigator();
        }

        this.attachBridgeSubscriptions();
      }
    } catch {
      this.connected = false;
      this.syncLanguageFromNavigator();
    }

    this.initialized = true;
    this.callbacks.onAudioStateChange(this.audioEnabled);
    this.callbacks.onPauseStateChange(this.paused);
  }

  public getLanguage(): string {
    return this.language;
  }

  public getPlatformId(): string {
    return this.platformId;
  }

  public isAudioEnabled(): boolean {
    return this.audioEnabled;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public sendGameReady(): void {
    if (this.gameReadySent) {
      return;
    }
    this.gameReadySent = true;
    this.sendPlatformMessage('game_ready');
  }

  public sendGameplayStarted(): void {
    if (this.gameplayActive) {
      return;
    }
    this.gameplayActive = true;
    this.sendPlatformMessage('gameplay_started');
  }

  public sendGameplayStopped(): void {
    if (!this.gameplayActive) {
      return;
    }
    this.gameplayActive = false;
    this.sendPlatformMessage('gameplay_stopped');
  }

  public sendLevelStarted(levelId: number): void {
    this.sendPlatformMessage('level_started', { level: levelId });
  }

  public sendLevelCompleted(levelId: number): void {
    this.sendPlatformMessage('level_completed', { level: levelId });
  }

  public sendLevelFailed(levelId: number): void {
    this.sendPlatformMessage('level_failed', { level: levelId });
  }

  public isInterstitialSupported(): boolean {
    if (!this.connected || this.platformId === 'youtube') {
      return false;
    }
    return Boolean(this.bridge?.advertisement?.isInterstitialSupported);
  }

  public isRewardedSupported(): boolean {
    if (!this.connected || this.platformId === 'youtube') {
      return false;
    }
    return Boolean(this.bridge?.advertisement?.isRewardedSupported);
  }

  public showInterstitialIfSupported(placement?: string): boolean {
    if (!this.isInterstitialSupported()) {
      return false;
    }
    try {
      this.bridge?.advertisement?.showInterstitial?.(placement);
      return true;
    } catch {
      return false;
    }
  }

  public showRewardedIfSupported(placement?: string): boolean {
    if (!this.isRewardedSupported()) {
      return false;
    }
    try {
      this.bridge?.advertisement?.showRewarded?.(placement);
      return true;
    } catch {
      return false;
    }
  }

  public async loadCloudStorage(key: string): Promise<unknown | null> {
    if (!this.connected || typeof this.bridge?.storage?.get !== 'function') {
      return null;
    }
    try {
      const raw = await Promise.race([
        this.bridge.storage.get(key),
        new Promise<null>((resolve) => {
          window.setTimeout(() => resolve(null), 1200);
        }),
      ]);
      const item = Array.isArray(raw) ? raw[0] : raw;
      if (item === null || item === undefined || item === '') {
        return null;
      }
      if (typeof item === 'string') {
        return JSON.parse(item) as unknown;
      }
      if (typeof item === 'object') {
        return item;
      }
      return null;
    } catch {
      return null;
    }
  }

  public async saveCloudStorage(key: string, payload: unknown): Promise<void> {
    if (!this.connected || typeof this.bridge?.storage?.set !== 'function') {
      return;
    }
    try {
      await this.bridge.storage.set(key, JSON.stringify(payload));
    } catch {
      // Fall back cleanly to localStorage persistence.
    }
  }

  public getDebugState(): BridgeDebugState {
    return {
      initialized: this.initialized,
      connected: this.connected,
      platformId: this.platformId,
      language: this.language,
      isAudioEnabled: this.audioEnabled,
      isPaused: this.paused,
      gameReadySent: this.gameReadySent,
      gameplayActive: this.gameplayActive,
      isInterstitialSupported: this.isInterstitialSupported(),
      isRewardedSupported: this.isRewardedSupported(),
      sentMessages: [...this.sentMessages],
    };
  }

  private sendPlatformMessage(message: string, options?: Record<string, unknown>): void {
    this.sentMessages.push(options ? `${message}:${JSON.stringify(options)}` : message);
    if (this.sentMessages.length > 40) {
      this.sentMessages.shift();
    }
    if (!this.connected || typeof this.bridge?.platform?.sendMessage !== 'function') {
      return;
    }
    try {
      const res = options
        ? this.bridge.platform.sendMessage(message, options)
        : this.bridge.platform.sendMessage(message);
      void Promise.resolve(res).catch(() => {
        // Ignore host messaging rejection in preview environments.
      });
    } catch {
      // Ignore synchronous host messaging errors.
    }
  }

  private attachBridgeSubscriptions(): void {
    if (this.subscriptionsAttached || !this.bridge) {
      return;
    }
    this.subscriptionsAttached = true;

    const handleAudio = (arg?: unknown): void => {
      const next =
        typeof arg === 'boolean'
          ? arg
          : typeof this.bridge?.platform?.isAudioEnabled === 'boolean'
            ? this.bridge.platform.isAudioEnabled
            : true;
      this.audioEnabled = next;
      this.callbacks?.onAudioStateChange(next);
    };

    const handlePause = (arg?: unknown): void => {
      const next =
        typeof arg === 'boolean'
          ? arg
          : typeof this.bridge?.platform?.isPaused === 'boolean'
            ? this.bridge.platform.isPaused
            : false;
      this.paused = next;
      this.callbacks?.onPauseStateChange(next);
    };

    const handleVisibility = (arg?: unknown): void => {
      if (arg === 'hidden') {
        handlePause(true);
      } else if (arg === 'visible') {
        const platPaused = this.bridge?.platform?.isPaused;
        handlePause(typeof platPaused === 'boolean' ? platPaused : false);
      }
    };

    const emitters: Array<{ on?: (e: string, cb: (a?: unknown) => void) => void }> = [];
    if (this.bridge.platform && typeof this.bridge.platform.on === 'function') {
      emitters.push(this.bridge.platform);
    }
    if (typeof this.bridge.on === 'function' && (this.bridge as unknown) !== this.bridge.platform) {
      emitters.push(this.bridge);
    }

    for (const emitter of emitters) {
      emitter.on?.(EVENT_AUDIO_STATE_CHANGED, handleAudio);
      emitter.on?.(EVENT_PAUSE_STATE_CHANGED, handlePause);
      emitter.on?.(EVENT_VISIBILITY_STATE_CHANGED, handleVisibility);
    }
  }

  private getSafePlatformPaused(): boolean {
    if (!this.connected || !this.bridge?.isInitialized) {
      return false;
    }
    const platPaused = this.bridge.platform?.isPaused;
    return typeof platPaused === 'boolean' ? platPaused : false;
  }

  private attachVisibilityFallbacks(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.paused = true;
          this.callbacks?.onPauseStateChange(true);
        } else {
          this.paused = this.getSafePlatformPaused();
          this.callbacks?.onPauseStateChange(this.paused);
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('blur', () => {
        this.paused = true;
        this.callbacks?.onPauseStateChange(true);
      });
      window.addEventListener('focus', () => {
        this.paused = this.getSafePlatformPaused();
        this.callbacks?.onPauseStateChange(this.paused);
      });
    }
  }

  private syncLanguageFromNavigator(): void {
    try {
      const lang = navigator.language || 'en';
      this.language = lang.split('-')[0].toLowerCase() || 'en';
    } catch {
      this.language = 'en';
    }
  }
}
