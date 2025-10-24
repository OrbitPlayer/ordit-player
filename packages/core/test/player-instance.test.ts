import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PlayerInstance } from '../src';

function createContainer() {
  const el = document.createElement('div');
  el.style.position = 'relative';
  document.body.appendChild(el);
  return el;
}

describe('PlayerInstance basic', () => {
  let container: HTMLElement;
  beforeEach(() => {
    document.body.innerHTML = '';
    container = createContainer();
  });

  it('creates video and exposes initial snapshot', () => {
    const p = new PlayerInstance(container, { muted: true, preload: 'metadata' });
    const s = p.getState();
    expect(typeof s.duration).toBe('number');
    expect(s.muted).toBe(true);
    expect(p.video).toBeInstanceOf(HTMLVideoElement);
    // iOS inline attributes present
    expect(p.video.getAttribute('playsinline')).toBe('true');
    expect(p.video.getAttribute('webkit-playsinline')).toBe('true');
  });

  it('precise subscribe by keys', () => {
    const p = new PlayerInstance(container, {});
    let countAll = 0;
    let countTime = 0;
    p.subscribe(() => { countAll++; });
    p.subscribe(() => { countTime++; }, ['currentTime']);
    // change time
    p.video.currentTime = 2;
    p.flush();
    expect(countAll).toBeGreaterThan(0);
    expect(countTime).toBe(2); // initial + flush
  });

  it('supports action hooks before/after', async () => {
    const p = new PlayerInstance(container, {});
    const order: string[] = [];
    p.registerActionHook({
      priority: 10,
      before: (a) => order.push('b1:' + a),
      after: (a) => order.push('a1:' + a)
    });
    p.registerActionHook({
      priority: 1,
      before: (a) => order.push('b2:' + a),
      after: (a) => order.push('a2:' + a)
    });
    await p.play();
    expect(order.join(',')).toContain('b1:play');
    expect(order.join(',')).toContain('a2:play');
  });

  it('action hooks isolate errors and preserve execution', async () => {
    const p = new PlayerInstance(container, {});
    const order: string[] = [];
    p.registerActionHook({ before: () => { throw new Error('boom'); } });
    p.registerActionHook({ after: (a) => order.push('after:' + a) });
    await p.pause();
    expect(order).toContain('after:pause');
  });

  it('deriver unsubscribe removes computed fields on next flush', () => {
    const p = new PlayerInstance(container, {});
    const unsub = p.registerStateDeriver('x', () => ({ foo: 1 }));
    expect((p.getState() as any).foo).toBe(1);
    unsub();
    p.flush();
    expect((p.getState() as any).foo).toBeUndefined();
  });

  it('state deriver adds computed field', () => {
    const p = new PlayerInstance(container, {});
    const unsub = p.registerStateDeriver('progress', s => ({ progressPercent: s.duration ? (s.currentTime / s.duration) * 100 : 0 }));
    const s = p.getState() as any;
    expect(typeof s.progressPercent).toBe('number');
    unsub();
  });

  it('event bus emits statechange only once per frame', () => {
    const p = new PlayerInstance(container, {});
    const handler = vi.fn();
    p.on('statechange', handler);
    p.video.currentTime = 1;
    p.video.dispatchEvent(new Event('timeupdate'));
    p.video.dispatchEvent(new Event('progress'));
    p.flush();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('custom PiP provider toggles states via API', async () => {
    const p = new PlayerInstance(container, {});
    let pip = false;
    const unsub = p.setPiPProvider({
      request: () => { pip = true; },
      exit: () => { pip = false; },
      isPiP: () => pip
    });
    await p.requestPiP();
    p.flush();
    expect(p.getState().isPiP).toBe(true);
    await p.exitPiP();
    p.flush();
    expect(p.getState().isPiP).toBe(false);
    unsub();
  });

  it('destroy stops emitting updates', () => {
    const p = new PlayerInstance(container, {});
    const handler = vi.fn();
    p.on('statechange', handler);
    p.destroy();
    p.video.dispatchEvent(new Event('timeupdate'));
    p.flush();
    expect(handler).toHaveBeenCalledTimes(0);
  });

  it('fullscreen provider can be swapped', async () => {
    const p = new PlayerInstance(container, {});
    let fs = false;
    const unsub = p.setFullscreenProvider({
      request: () => { fs = true; },
      exit: () => { fs = false; },
      isFullscreen: () => fs
    });
    await p.requestFullscreen();
    p.flush();
    expect(p.getState().isFullscreen).toBe(true);
    await p.exitFullscreen();
    p.flush();
    expect(p.getState().isFullscreen).toBe(false);
    unsub();
  });

  it('destroy removes video element', () => {
    const p = new PlayerInstance(container, {});
    const el = p.video;
    p.destroy();
    expect(el.isConnected).toBe(false);
  });
});
