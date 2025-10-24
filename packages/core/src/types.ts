export type Unsubscribe = () => void;

export interface PlayerOptions {
  src?: string;
  poster?: string;
  preload?: 'none' | 'metadata' | 'auto';
  playsInline?: boolean;
  muted?: boolean;
  removeOnDestroy?: boolean;
  controls?: boolean;
}

export interface PlayerSnapshot {
  ready: boolean;
  playing: boolean;
  duration: number;
  currentTime: number;
  buffered: number;
  volume: number; // 0..1
  muted: boolean;
  playbackRate: number;
  isFullscreen: boolean;
  isPiP: boolean;
}

export type AnySnapshot = PlayerSnapshot & Record<string, any>;

export type PlayerEventName =
  | 'ready'
  | 'play'
  | 'pause'
  | 'ended'
  | 'timeupdate'
  | 'progress'
  | 'ratechange'
  | 'volumechange'
  | 'fullscreenchange'
  | 'pipchange'
  | 'statechange'
  | 'destroy';

export interface FullscreenProvider {
  request(target: Element): Promise<void> | void;
  exit(): Promise<void> | void;
  isFullscreen(target?: Element): boolean;
}

export interface PiPProvider {
  request(video: HTMLVideoElement): Promise<void> | void;
  exit(video: HTMLVideoElement): Promise<void> | void;
  isPiP(video: HTMLVideoElement): boolean;
}

export type ActionName =
  | 'load'
  | 'setSource'
  | 'play'
  | 'pause'
  | 'setCurrentTime'
  | 'setVolume'
  | 'setMuted'
  | 'setPlaybackRate'
  | 'requestFullscreen'
  | 'exitFullscreen'
  | 'requestPiP'
  | 'exitPiP'
  | 'destroy';

export type ActionHook = {
  before?: (action: ActionName, payload?: any) => void | Promise<void>;
  after?: (action: ActionName, payload?: any, error?: unknown) => void | Promise<void>;
  priority?: number; // desc
};

