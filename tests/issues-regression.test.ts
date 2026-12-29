import { describe, expect, test } from 'bun:test';
import { F4PlayerElement, registerF4Player } from '../src/index.js';
import { createFlvAdapter } from '../src/adapters/flv.js';
import { createHlsAdapter } from '../src/adapters/hls.js';

describe('GitHub Issues Regression Suite (#1 – #9)', () => {
  test('#2: renders pure HTML5 <video> inside Shadow DOM with zero Flash <object>/<embed>', () => {
    registerF4Player();
    const el = document.createElement('f4-player') as F4PlayerElement;
    el.setAttribute('src', 'https://example.com/movie.mp4');
    document.body.appendChild(el);

    expect(el.shadowRoot?.querySelector('video')).not.toBeNull();
    expect(el.shadowRoot?.querySelector('object, embed')).toBeNull();
    el.remove();
  });

  test('#1: exposes complete JavaScript API (play/pause/stop/state/getInfo().playing & custom events)', async () => {
    registerF4Player();
    const el = document.createElement('f4-player') as F4PlayerElement;
    document.body.appendChild(el);

    let playing = false;
    Object.defineProperty(el.video, 'paused', {
      configurable: true,
      get: () => !playing,
    });
    el.video.play = (async () => {
      playing = true;
      el.video.dispatchEvent(new Event('play'));
      el.video.dispatchEvent(new Event('playing'));
    }) as typeof el.video.play;
    el.video.pause = (() => {
      playing = false;
      el.video.dispatchEvent(new Event('pause'));
    }) as typeof el.video.pause;

    const events: string[] = [];
    el.addEventListener('f4:play', () => events.push('play'));
    el.addEventListener('f4:pause', () => events.push('pause'));

    expect(el.getInfo().playing).toBe(false);
    expect(await el.play()).toBe(true);
    expect(el.getInfo().playing).toBe(true);
    expect(el.state).toBe('playing');

    el.pause();
    expect(el.getInfo().playing).toBe(false);
    expect(el.state).toBe('paused');

    el.stop();
    expect(el.state).toBe('idle');
    expect(el.currentTime).toBe(0);
    expect(events).toEqual(['play', 'pause']);

    el.remove();
  });

  test('#3: reflects poster/thumbnail attribute and property cleanly onto the inner <video>', () => {
    registerF4Player();
    const el = document.createElement('f4-player') as F4PlayerElement;
    el.setAttribute('poster', 'https://example.com/thumb.jpg');
    el.setAttribute('src', 'https://example.com/video.mp4');
    document.body.appendChild(el);

    expect(el.poster).toBe('https://example.com/thumb.jpg');
    expect(el.video.getAttribute('poster')).toBe('https://example.com/thumb.jpg');

    el.poster = 'https://example.com/thumb-2.jpg';
    expect(el.video.getAttribute('poster')).toBe('https://example.com/thumb-2.jpg');

    el.poster = '';
    expect(el.video.hasAttribute('poster')).toBe(false);
    el.remove();
  });

  test('#9: shows centered big Play button in idle (before playing), paused, and ended states, hiding during playback', () => {
    registerF4Player();
    const el = document.createElement('f4-player') as F4PlayerElement;
    document.body.appendChild(el);

    const stage = el.shadowRoot!.querySelector('.stage')!;
    const bigPlay = el.shadowRoot!.querySelector('.big-play')!;
    expect(bigPlay).not.toBeNull();
    expect(stage.classList.contains('is-idle')).toBe(true);

    // Entering playing clears idle/paused
    el.video.dispatchEvent(new Event('playing'));
    expect(stage.classList.contains('is-playing')).toBe(true);
    expect(stage.classList.contains('is-idle')).toBe(false);
    expect(stage.classList.contains('is-paused')).toBe(false);

    // Pausing re-activates is-paused so center Play button is visible
    el.video.dispatchEvent(new Event('pause'));
    expect(stage.classList.contains('is-paused')).toBe(true);

    // Ending activates is-ended for Replay
    el.video.dispatchEvent(new Event('ended'));
    expect(stage.classList.contains('is-ended')).toBe(true);

    el.remove();
  });

  test('#8: auto-hides bottom control bar after hide-delay timeout during playback and restores on pointer move', async () => {
    registerF4Player();
    const el = document.createElement('f4-player') as F4PlayerElement;
    el.setAttribute('hide-delay', '30');
    document.body.appendChild(el);

    Object.defineProperty(el.video, 'paused', { configurable: true, get: () => false });
    const stage = el.shadowRoot!.querySelector('.stage')!;

    expect(el.hideDelay).toBe(30);
    el.video.dispatchEvent(new Event('playing'));
    expect(stage.classList.contains('is-controls-hidden')).toBe(false);

    await new Promise((r) => setTimeout(r, 60));
    expect(stage.classList.contains('is-controls-hidden')).toBe(true);

    // Pointer activity restores bottom panel immediately
    stage.dispatchEvent(new Event('pointermove', { bubbles: true }));
    expect(stage.classList.contains('is-controls-hidden')).toBe(false);

    el.remove();
  });

  test('#6: emits a clear actionable f4:error for raw rtmp:// URLs while supporting HLS & HTTP-FLV adapters', async () => {
    registerF4Player();
    const el = document.createElement('f4-player') as F4PlayerElement;
    document.body.appendChild(el);

    let errMsg = '';
    el.addEventListener('f4:error', (e) => {
      errMsg = (e as CustomEvent<{ message: string }>).detail.message;
    });

    el.src = 'rtmp://cdn1.iranseda.ir/tv-irib-tv1/4-1-24k240k';
    await Promise.resolve();
    expect(errMsg).toMatch(/RTMP.*HLS.*FLV/i);

    // Modern replacements (HLS & HTTP-FLV) are cleanly detected by adapters
    expect(createHlsAdapter().canPlay('https://example.com/live/stream.m3u8', el.video)).toBe(true);
    expect(createFlvAdapter().canPlay('https://example.com/live/stream.flv', el.video)).toBe(true);

    el.remove();
  });
});
