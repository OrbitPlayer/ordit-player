import type { PlayerOptions, PlayerSnapshot } from '../types';

export class PlayerCore {
  public readonly video: HTMLVideoElement;
  public readonly container: HTMLElement;

  constructor(container: HTMLElement, options: PlayerOptions = {}) {
    const v = document.createElement('video');
    v.preload = options.preload ?? 'metadata';
    (v as any).playsInline = options.playsInline ?? true;
    v.setAttribute('playsinline', 'true');
    v.setAttribute('webkit-playsinline', 'true');
    if (options.poster) v.poster = options.poster;
    if (options.muted != null) v.muted = options.muted;
    if (options.src) v.src = options.src;
    v.controls = options.controls ?? false;
    container.appendChild(v);
    this.video = v;
    this.container = container;
  }

  getInitialSnapshot(): PlayerSnapshot {
    const v = this.video;
    return {
      ready: !!(v.readyState >= 1),
      playing: !v.paused && !v.ended,
      duration: v.duration || 0,
      currentTime: v.currentTime || 0,
      buffered: v.buffered?.length ? v.buffered.end(v.buffered.length - 1) : 0,
      volume: v.volume,
      muted: v.muted,
      playbackRate: v.playbackRate || 1,
      isFullscreen: false,
      isPiP: false
    };
  }

  play() { return this.video.play(); }
  pause() { this.video.pause(); }
  setCurrentTime(t: number) { this.video.currentTime = t; }
  setVolume(v: number) { this.video.volume = Math.min(1, Math.max(0, v)); }
  setMuted(m: boolean) { this.video.muted = m; }
  setPlaybackRate(r: number) { this.video.playbackRate = r; }
  setSource(src: string) { this.video.src = src; }
  load() { this.video.load(); }
}
