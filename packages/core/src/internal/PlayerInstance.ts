import { PlayerCore } from './PlayerCore';
import { PlayerStore } from './PlayerStore';
import { createDefaultFullscreenProvider, createDefaultPiPProvider } from './providers';
import type { ActionHook, ActionName, AnySnapshot, PiPProvider, PlayerOptions, PlayerSnapshot, PlayerEventName, Unsubscribe, FullscreenProvider } from '../types';

export class PlayerInstance {
  private core: PlayerCore;
  private store: PlayerStore;
  private rafId: number | null = null;
  private events = new Map<PlayerEventName, Set<(...args: any[]) => void>>();
  private hooks: ActionHook[] = [];
  private derivers = new Map<string, (s: PlayerSnapshot) => Record<string, any>>();
  private fsProvider: FullscreenProvider;
  private pipProvider: PiPProvider;

  constructor(container: HTMLElement, options: PlayerOptions = {}) {
    this.core = new PlayerCore(container, options);
    this.store = new PlayerStore(this.core.getInitialSnapshot());
    this.fsProvider = createDefaultFullscreenProvider();
    this.pipProvider = createDefaultPiPProvider();
    this.bindMediaEvents();
  }

  private bindMediaEvents() {
    const v = this.core.video;
    const schedule = () => this.scheduleFrame();
    v.addEventListener('loadedmetadata', schedule);
    v.addEventListener('play', schedule);
    v.addEventListener('pause', schedule);
    v.addEventListener('ended', schedule);
    v.addEventListener('timeupdate', schedule);
    v.addEventListener('volumechange', schedule);
    v.addEventListener('ratechange', schedule);
    v.addEventListener('progress', schedule);
    v.addEventListener('seeking', schedule);
    v.addEventListener('seeked', schedule);

    document.addEventListener('fullscreenchange', schedule);
    // WebKit legacy
    document.addEventListener('webkitfullscreenchange' as any, schedule);
    v.addEventListener('enterpictureinpicture' as any, schedule);
    v.addEventListener('leavepictureinpicture' as any, schedule);
  }

  private scheduleFrame() {
    if (this.rafId != null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.flushSnapshot();
    });
  }

  private flushSnapshot() {
    const v = this.core.video;
    const base: PlayerSnapshot = {
      ready: !!(v.readyState >= 1),
      playing: !v.paused && !v.ended,
      duration: v.duration || 0,
      currentTime: v.currentTime || 0,
      buffered: v.buffered?.length ? v.buffered.end(v.buffered.length - 1) : 0,
      volume: v.volume,
      muted: v.muted,
      playbackRate: v.playbackRate || 1,
      isFullscreen: this.fsProvider.isFullscreen(this.core.container),
      isPiP: this.pipProvider.isPiP(v)
    };
    let derived: Record<string, any> = {};
    for (const compute of this.derivers.values()) {
      try { Object.assign(derived, compute(base)); } catch {}
    }
    const next: AnySnapshot = Object.assign({}, base, derived);
    this.store.setState(next);
    this.emit('statechange', next);
  }

  // Public API
  private async runAction(name: ActionName, fn: () => any, payload?: any) {
    const hooks = [...this.hooks].sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
    for (const h of hooks) { try { await h.before?.(name, payload); } catch {} }
    let err: unknown;
    try {
      const ret = await fn();
      return ret;
    } catch (e) {
      err = e;
      throw e;
    } finally {
      for (const h of hooks) { try { await h.after?.(name, payload, err); } catch {} }
    }
  }

  play() { return this.runAction('play', () => this.core.play()); }
  pause() { return this.runAction('pause', () => this.core.pause()); }
  setCurrentTime(t: number) { return this.runAction('setCurrentTime', () => this.core.setCurrentTime(t), t); }
  setVolume(v: number) { return this.runAction('setVolume', () => this.core.setVolume(v), v); }
  setMuted(m: boolean) { return this.runAction('setMuted', () => this.core.setMuted(m), m); }
  setPlaybackRate(r: number) { return this.runAction('setPlaybackRate', () => this.core.setPlaybackRate(r), r); }
  setSource(src: string) { return this.runAction('setSource', () => this.core.setSource(src), src); }
  load() { return this.runAction('load', () => this.core.load()); }

  async requestFullscreen() { return this.runAction('requestFullscreen', () => this.fsProvider.request(this.core.container)); }
  async exitFullscreen() { return this.runAction('exitFullscreen', () => this.fsProvider.exit()); }
  async requestPiP() { return this.runAction('requestPiP', () => this.pipProvider.request(this.core.video)); }
  async exitPiP() { return this.runAction('exitPiP', () => this.pipProvider.exit(this.core.video)); }

  getState() { return this.store.getState(); }
  subscribe(cb: (s: AnySnapshot) => void, keys?: string[]): Unsubscribe { return this.store.subscribe(cb, keys); }

  on(event: PlayerEventName, cb: (...args: any[]) => void): Unsubscribe {
    const set = this.events.get(event) ?? new Set();
    set.add(cb);
    this.events.set(event, set);
    return () => set.delete(cb);
  }
  off(event: PlayerEventName, cb: (...args: any[]) => void) {
    this.events.get(event)?.delete(cb);
  }
  emit(event: PlayerEventName, ...args: any[]) {
    const set = this.events.get(event);
    if (!set) return;
    for (const fn of set) try { fn(...args); } catch {}
  }

  registerActionHook(hook: ActionHook): Unsubscribe {
    this.hooks.push(hook);
    return () => {
      const i = this.hooks.indexOf(hook);
      if (i >= 0) this.hooks.splice(i, 1);
    };
  }

  registerStateDeriver(id: string, compute: (s: PlayerSnapshot) => Record<string, any>): Unsubscribe {
    this.derivers.set(id, compute);
    this.flushSnapshot();
    return () => { this.derivers.delete(id); this.flushSnapshot(); };
  }

  flush() { this.flushSnapshot(); }

  get video() { return this.core.video; }

  destroy() {
    this.runAction('destroy', () => {
      if (this.rafId != null) cancelAnimationFrame(this.rafId);
      if (this.core.video.isConnected) this.core.video.remove();
      this.events.clear();
      this.hooks = [];
      this.derivers.clear();
    });
  }

  setFullscreenProvider(p: FullscreenProvider): Unsubscribe {
    const prev = this.fsProvider;
    this.fsProvider = p;
    this.scheduleFrame();
    return () => { this.fsProvider = prev; this.scheduleFrame(); };
  }

  setPiPProvider(p: PiPProvider): Unsubscribe {
    const prev = this.pipProvider;
    this.pipProvider = p;
    this.scheduleFrame();
    return () => { this.pipProvider = prev; this.scheduleFrame(); };
  }
}
