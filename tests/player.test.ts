import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import '../src/index.js';
import { F4PlayerElement } from '../src/index.js';
import type { F4MediaAdapter } from '../src/types.js';

function createPlayer(attrs: Record<string, string> = {}): F4PlayerElement {
  const el = document.createElement('f4-player') as F4PlayerElement;
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  document.body.append(el);
  return el;
}

describe('<f4-player> Web Component', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    F4PlayerElement.clearAdapters();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('registers the custom element with an open shadow root', () => {
    expect(customElements.get('f4-player')).toBe(F4PlayerElement);
    const player = createPlayer({ src: 'https://example.com/demo.mp4', skin: 'classic-2011' });
    expect(player.shadowRoot).not.toBeNull();
    expect(player.skin).toBe('classic-2011');
    expect(player.src).toBe('https://example.com/demo.mp4');
    expect(player.video.src).toBe('https://example.com/demo.mp4');
  });

  it('reflects boolean and numeric properties cleanly', () => {
    const player = createPlayer({ loop: '', muted: '', volume: '0.4', playbackrate: '1.5' });
    expect(player.loop).toBe(true);
    expect(player.muted).toBe(true);
    expect(player.volume).toBeCloseTo(0.4);
    expect(player.playbackRate).toBeCloseTo(1.5);

    player.muted = false;
    expect(player.hasAttribute('muted')).toBe(false);
    expect(player.video.muted).toBe(false);

    player.setVolume(0.75);
    expect(player.volume).toBeCloseTo(0.75);
    player.toggleMute();
    expect(player.muted).toBe(true);
    player.toggleMute();
    expect(player.muted).toBe(false);
    expect(player.volume).toBeCloseTo(0.75);
  });

  it('emits f4:ready on first connection and stays idempotent on reconnect', () => {
    const el = document.createElement('f4-player') as F4PlayerElement;
    const onReady = mock(() => {});
    el.addEventListener('f4:ready', onReady);

    document.body.append(el);
    expect(onReady).toHaveBeenCalledTimes(1);

    el.remove();
    document.body.append(el);
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('updates seek, playbackRate, and frame stepping accurately', () => {
    const player = createPlayer({ src: 'https://example.com/demo.mp4' });
    Object.defineProperty(player.video, 'duration', { value: 120, configurable: true });
    player.video.currentTime = 10;

    expect(player.seek(45)).toBe(45);
    expect(player.currentTime).toBe(45);

    expect(player.seekBy(15)).toBe(60);
    expect(player.seek(999)).toBe(120);

    player.stepFrame(3, 30);
    expect(player.currentTime).toBeCloseTo(120);

    player.seek(10);
    player.stepFrame(-3, 30);
    expect(player.currentTime).toBeCloseTo(9.9);
  });

  it('handles keyboard shortcuts on the player stage', () => {
    const player = createPlayer({ src: 'https://example.com/demo.mp4' });
    Object.defineProperty(player.video, 'duration', { value: 100, configurable: true });
    player.video.currentTime = 20;

    const stage = player.shadowRoot!.querySelector('.stage') as HTMLElement;

    stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(player.currentTime).toBe(25);

    stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    expect(player.currentTime).toBe(15);

    stage.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    expect(player.muted).toBe(true);

    stage.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }));
    expect(player.currentTime).toBe(50);
  });

  it('supports custom media adapters via use() and registerAdapter()', async () => {
    const attach = mock(() => {});
    const detach = mock(() => {});
    const customAdapter: F4MediaAdapter = {
      name: 'mock-flv',
      canPlay: (src) => src.endsWith('.flv'),
      attach,
      detach,
    };

    F4PlayerElement.registerAdapter(customAdapter);
    const player = createPlayer({ src: 'https://stream.example.com/live.flv', live: '' });

    await Promise.resolve();
    expect(attach).toHaveBeenCalledTimes(1);
    expect(attach).toHaveBeenCalledWith(
      'https://stream.example.com/live.flv',
      player.video,
      { live: true }
    );
    expect(player.getInfo().adapter).toBe('mock-flv');
    expect(player.live).toBe(true);

    player.destroy();
    expect(detach).toHaveBeenCalledTimes(1);
  });

  it('reports info snapshot and resets cleanly on stop()', () => {
    const player = createPlayer({ src: 'https://example.com/video.mp4' });
    Object.defineProperty(player.video, 'duration', { value: 60, configurable: true });
    player.seek(30);
    const info = player.getInfo();
    expect(info.progress).toBeCloseTo(0.5);
    expect(info.duration).toBe(60);

    player.stop();
    expect(player.currentTime).toBe(0);
    expect(player.state).toBe('idle');
  });
});
