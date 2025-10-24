import { PlayerInstance } from '@orbit-player/core';

const stage = document.getElementById('stage')!;
let player: PlayerInstance;
try {
  player = new PlayerInstance(stage, { muted: true, preload: 'metadata' });
  console.log('[demo] PlayerInstance created');
  (window as any).player = player; // 提前暴露，便于调试
} catch (e) {
  console.error('[demo] Failed to create player', e);
  const errEl = document.getElementById('last-error');
  if (errEl) errEl.textContent = 'init failed: ' + (e as any)?.message;
  throw e;
}

// 捕获全局错误到日志
window.addEventListener('error', (ev) => {
  const errEl = document.getElementById('last-error');
  if (errEl) errEl.textContent = String(ev.error?.message || ev.message || ev);
});
window.addEventListener('unhandledrejection', (ev) => {
  const errEl = document.getElementById('last-error');
  if (errEl) errEl.textContent = String((ev.reason && (ev.reason.message || ev.reason)) || 'unhandled rejection');
});

// 默认加载谷歌公开示例视频源
const DEFAULT_SRC = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4';
const startTs = performance.now();
player.setSource(DEFAULT_SRC);
player.load();
player.play().catch(() => {});

// 设置一个可用的视频源（如需更换，在此修改 URL）
// 也可以注释掉这一行，然后在控制台调用 player.setSource(url)
// 注意：受浏览器跨域策略与自动播放策略影响
// player.setSource('https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4');

// 控件绑定（等待 DOM 就绪以避免早期执行）
function onReady(fn: () => void) {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fn, { once: true });
  } else {
    fn();
  }
}

function bindControls() {
  const $ = (id: string) => document.getElementById(id);
  const bind = (id: string, type: string, handler: EventListener) => {
    const el = $(id);
    if (!el) { console.warn('[demo] missing element #' + id); return; }
    el.addEventListener(type, handler);
  };

  bind('play', 'click', () => { player.play(); });
  bind('pause', 'click', () => { player.pause(); });
  bind('fs-enter', 'click', () => { player.requestFullscreen(); });
  bind('fs-exit', 'click', () => { player.exitFullscreen(); });
  bind('pip-enter', 'click', () => { player.requestPiP().catch(() => {}); });
  bind('pip-exit', 'click', () => { player.exitPiP().catch(() => {}); });
  bind('mute', 'click', () => { player.setMuted(!player.getState().muted); });

  bind('rate', 'change', (e: Event) => {
    const v = parseFloat((e.target as HTMLSelectElement).value);
    player.setPlaybackRate(v);
  });
  bind('vol', 'input', (e: Event) => {
    const v = parseFloat((e.target as HTMLInputElement).value);
    player.setVolume(v);
  });
  bind('seek', 'input', (e: Event) => {
    const ratio = parseFloat((e.target as HTMLInputElement).value) / 100;
    const s = player.getState();
    if (s.duration) player.setCurrentTime(s.duration * ratio);
  });

  player.subscribe((s) => {
    const slider = document.getElementById('seek') as HTMLInputElement | null;
    if (slider && s.duration) slider.value = String(Math.round((s.currentTime / s.duration) * 100));
  });
}

onReady(bindControls);

// 暴露到 window 方便手动试验
Object.assign(window as any, { player });

// 动态加载源
onReady(() => {
  document.getElementById('load')?.addEventListener('click', () => {
    const url = (document.getElementById('src') as HTMLInputElement | null)?.value.trim();
    if (url) {
      player.setSource(url);
      player.load();
      player.play().catch(() => {});
    }
  });
});

// 展示 flush、destroy、订阅计数、状态
const logEl = document.getElementById('log') as HTMLPreElement;
function log(line: string) {
  const ts = new Date().toLocaleTimeString();
  logEl.textContent += `[${ts}] ${line}\n`;
  logEl.scrollTop = logEl.scrollHeight;
}
onReady(() => {
  (document.getElementById('flush') as HTMLElement | null)?.addEventListener('click', () => { player.flush(); log('flush()'); });
  (document.getElementById('destroy') as HTMLElement | null)?.addEventListener('click', () => { player.destroy(); log('destroy()'); });
  (document.getElementById('reset-log') as HTMLElement | null)?.addEventListener('click', () => { logEl.textContent = ''; });
  (document.getElementById('emit-custom') as HTMLElement | null)?.addEventListener('click', () => {
    (player as any).emit('custom', { who: 'demo', at: Date.now() });
    log('emit: custom {who:"demo"}');
  });
});

// 订阅：全量与按键
let countAll = 0; let countTime = 0;
player.subscribe(() => { (document.getElementById('count-all')!).textContent = String(++countAll); });
player.subscribe(() => { (document.getElementById('count-time')!).textContent = String(++countTime); }, ['currentTime']);

// 状态显示 + statechange
const elPlaying = document.getElementById('state-playing')!;
const elTime = document.getElementById('state-time')!;
const elVol = document.getElementById('state-volume')!;
const elRate = document.getElementById('state-rate')!;
const elFS = document.getElementById('state-fs')!;
const elPIP = document.getElementById('state-pip')!;
const elProg = document.getElementById('state-progress')!;
const elBuff = document.getElementById('state-buffered')!;
const elFFF = document.getElementById('state-fff')!;
let firstFrameMs: number | null = null;
function syncState() {
  const s = player.getState() as any;
  elPlaying.textContent = `playing: ${s.playing}`;
  elTime.textContent = `time: ${s.currentTime.toFixed(1)} / ${isFinite(s.duration) ? s.duration.toFixed(1) : '0'}`;
  elVol.textContent = `volume: ${s.volume.toFixed(2)} muted: ${s.muted}`;
  elRate.textContent = `rate: ${s.playbackRate}`;
  elFS.textContent = `fullscreen: ${s.isFullscreen}`;
  elPIP.textContent = `pip: ${s.isPiP}`;
  elProg.textContent = `progress%: ${typeof s.progressPercent === 'number' ? s.progressPercent.toFixed(1) : 0}`;
  const bufPct = s.duration ? (s.buffered / s.duration) * 100 : 0;
  elBuff.textContent = `buffered%: ${bufPct.toFixed(1)}`;
  elFFF.textContent = `firstFrameMs: ${firstFrameMs != null ? firstFrameMs.toFixed(1) : '-'}`;
}
player.subscribe(syncState);
player.on('statechange', () => log('event: statechange'));
(player as any).on('custom', (payload: any) => log(`on: custom ${JSON.stringify(payload)}`));

// 原生媒体事件日志 & 错误展示
const v = player.video;
const elErr = document.getElementById('last-error')!;
let logTimeupdate = false; let logProgress = false;
(document.getElementById('log-timeupdate') as HTMLInputElement).addEventListener('change', e => { logTimeupdate = (e.target as HTMLInputElement).checked; });
(document.getElementById('log-progress') as HTMLInputElement).addEventListener('change', e => { logProgress = (e.target as HTMLInputElement).checked; });
v.addEventListener('play', () => log('media: play'));
v.addEventListener('pause', () => log('media: pause'));
v.addEventListener('ended', () => log('media: ended'));
v.addEventListener('loadedmetadata', () => log('media: loadedmetadata'));
v.addEventListener('playing', () => {
  if (firstFrameMs == null) {
    // fallback: measure on playing if available
    firstFrameMs = performance.now() - startTs;
    player.flush();
  }
});
v.addEventListener('ratechange', () => log(`media: ratechange ${v.playbackRate}`));
v.addEventListener('volumechange', () => log(`media: volumechange vol=${v.volume.toFixed(2)} muted=${v.muted}`));
v.addEventListener('timeupdate', () => {
  if (firstFrameMs == null && v.currentTime > 0) {
    firstFrameMs = performance.now() - startTs;
    player.flush();
  }
  if (logTimeupdate) log(`media: timeupdate ${v.currentTime.toFixed(2)}`);
});
v.addEventListener('progress', () => { if (logProgress) log('media: progress'); });
v.addEventListener('error', () => {
  const err = (v.error && v.error.code) ? `code=${v.error.code}` : 'unknown';
  elErr.textContent = `MediaError ${err}`;
  log(`media: error ${err}`);
});
onReady(() => { (document.getElementById('clear-error') as HTMLElement | null)?.addEventListener('click', () => { elErr.textContent = '无'; }); });

// Action Hooks 开关
let unhook: null | (() => void) = null;
onReady(() => (document.getElementById('toggle-hooks') as HTMLInputElement | null)?.addEventListener('change', (e) => {
  const checked = (e.target as HTMLInputElement).checked;
  if (checked) {
    unhook = player.registerActionHook({
      priority: 10,
      before: (a) => log(`hook.before ${a}`),
      after: (a, _p, err) => log(`hook.after ${a}${err ? ' (error)' : ''}`)
    });
    log('Action Hooks enabled');
  } else {
    unhook?.(); unhook = null; log('Action Hooks disabled');
  }
}));
onReady(() => document.getElementById('load-invalid')?.addEventListener('click', () => {
  const bad = 'https://example.invalid/not-found.mp4';
  const input = document.getElementById('src') as HTMLInputElement | null;
  if (input) input.value = bad;
  player.setSource(bad);
  player.load();
  player.play().catch(() => {});
}));

// Deriver（进度百分比）
let unDeriver: null | (() => void) = null;
function ensureDeriver(on: boolean) {
  if (on && !unDeriver) {
    unDeriver = player.registerStateDeriver('metrics', s => ({
      progressPercent: s.duration ? (s.currentTime / s.duration) * 100 : 0,
      bufferedPercent: s.duration ? (s.buffered / s.duration) * 100 : 0,
      firstFrameMs: firstFrameMs
    }));
    log('Deriver enabled');
    syncState();
  }
  if (!on && unDeriver) { unDeriver(); unDeriver = null; log('Deriver disabled'); syncState(); }
}
ensureDeriver(true);
onReady(() => (document.getElementById('toggle-deriver') as HTMLInputElement | null)?.addEventListener('change', (e) => ensureDeriver((e.target as HTMLInputElement).checked)));

// Mock Providers
let unFS: null | (() => void) = null;
let mockFSState = false;
onReady(() => (document.getElementById('mock-fs') as HTMLInputElement | null)?.addEventListener('change', (e) => {
  const on = (e.target as HTMLInputElement).checked;
  if (on) {
    unFS = player.setFullscreenProvider({
      request: () => { mockFSState = true; },
      exit: () => { mockFSState = false; },
      isFullscreen: () => mockFSState
    });
    log('Mock FS provider enabled');
  } else { unFS?.(); unFS = null; log('Mock FS provider disabled'); }
  player.flush();
}));

let unPIP: null | (() => void) = null;
let mockPIPState = false;
onReady(() => (document.getElementById('mock-pip') as HTMLInputElement | null)?.addEventListener('change', (e) => {
  const on = (e.target as HTMLInputElement).checked;
  if (on) {
    unPIP = player.setPiPProvider({
      request: () => { mockPIPState = true; },
      exit: () => { mockPIPState = false; },
      isPiP: () => mockPIPState
    });
    log('Mock PiP provider enabled');
  } else { unPIP?.(); unPIP = null; log('Mock PiP provider disabled'); }
  player.flush();
}));
