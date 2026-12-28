import { describe, expect, it, mock } from 'bun:test';
import { createFlvAdapter } from '../src/adapters/flv.js';
import { createHlsAdapter } from '../src/adapters/hls.js';

describe('streaming adapters', () => {
  it('detects HLS playlists and attaches via provided Hls constructor', async () => {
    const loadSource = mock(() => {});
    const attachMedia = mock(() => {});
    const destroy = mock(() => {});

    class MockHls {
      static isSupported = () => true;
      loadSource = loadSource;
      attachMedia = attachMedia;
      destroy = destroy;
    }

    const adapter = createHlsAdapter({ Hls: MockHls });
    const video = document.createElement('video');
    video.canPlayType = () => '';

    expect(adapter.canPlay('https://cdn.example.com/live/index.m3u8?token=1', video)).toBe(true);
    expect(adapter.canPlay('https://cdn.example.com/video.mp4', video)).toBe(false);

    await adapter.attach('https://cdn.example.com/live/index.m3u8', video, { live: true });
    expect(loadSource).toHaveBeenCalledWith('https://cdn.example.com/live/index.m3u8');
    expect(attachMedia).toHaveBeenCalledWith(video);

    adapter.detach(video);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it('detects FLV/F4V/TS streams and attaches via provided mpegts library', async () => {
    const attachMediaElement = mock(() => {});
    const load = mock(() => {});
    const unload = mock(() => {});
    const detachMediaElement = mock(() => {});
    const destroy = mock(() => {});

    const createPlayer = mock(() => ({
      attachMediaElement,
      load,
      unload,
      detachMediaElement,
      destroy,
    }));

    const adapter = createFlvAdapter({
      mpegts: {
        isSupported: () => true,
        createPlayer,
      },
    });
    const video = document.createElement('video');

    expect(adapter.canPlay('https://cdn.example.com/legacy.flv', video)).toBe(true);
    expect(adapter.canPlay('https://cdn.example.com/archive.f4v', video)).toBe(true);
    expect(adapter.canPlay('https://cdn.example.com/live/channel.ts', video)).toBe(true);
    expect(adapter.canPlay('https://cdn.example.com/video.mp4', video)).toBe(false);

    await adapter.attach('https://cdn.example.com/live/stream.flv', video, { live: true });
    expect(createPlayer).toHaveBeenCalledWith(
      { type: 'flv', url: 'https://cdn.example.com/live/stream.flv', isLive: true },
      expect.objectContaining({ enableWorker: true, liveBufferLatencyChasing: true })
    );
    expect(attachMediaElement).toHaveBeenCalledWith(video);
    expect(load).toHaveBeenCalledTimes(1);

    adapter.detach(video);
    expect(unload).toHaveBeenCalledTimes(1);
    expect(detachMediaElement).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledTimes(1);
  });
});
