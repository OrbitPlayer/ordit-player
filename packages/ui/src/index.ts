import type { PlayerInstance } from '@orbit-player/core';
import './styles.css';

export interface MinimalUIOptions {
  className?: string;
}

export function installMinimalUI(player: PlayerInstance, options: MinimalUIOptions = {}) {
  const video = player.video;
  const container = video.parentElement || video;
  const root = document.createElement('div');
  root.className = `orbitplayer-ui ${options.className || ''}`.trim();

  // Play/Pause button
  const btn = document.createElement('button');
  btn.className = 'op-btn op-play';
  const sync = () => {
    const s = player.getState();
    btn.textContent = s.playing ? 'Pause' : 'Play';
  };
  const unsub = player.subscribe(sync);
  btn.onclick = () => {
    const s = player.getState();
    if (s.playing) player.pause(); else player.play();
  };
  root.appendChild(btn);

  // Progress (read-only text for now)
  const time = document.createElement('span');
  time.className = 'op-time';
  const syncTime = () => {
    const s = player.getState();
    time.textContent = `${format(s.currentTime)} / ${format(s.duration)}`;
  };
  const unsub2 = player.subscribe(syncTime);
  root.appendChild(time);

  container.appendChild(root);
  sync();
  syncTime();

  return function uninstall() {
    unsub();
    unsub2();
    root.remove();
  };
}

function format(sec: number) {
  if (!isFinite(sec)) return '0:00';
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  const m = Math.floor((sec / 60) % 60).toString();
  const h = Math.floor(sec / 3600);
  return h > 0 ? `${h}:${m.padStart(2, '0')}:${s}` : `${m}:${s}`;
}
