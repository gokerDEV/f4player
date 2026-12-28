import type { F4AdapterAttachOptions, F4MediaAdapter } from '../types.js';

export interface MpegtsPlayerLike {
  attachMediaElement(video: HTMLVideoElement): void;
  load(): void;
  unload(): void;
  detachMediaElement(): void;
  destroy(): void;
}

export interface MpegtsLike {
  isSupported(): boolean;
  createPlayer(
    mediaDataSource: { type: 'flv' | 'mpegts'; url: string; isLive?: boolean },
    config?: Record<string, unknown>
  ): MpegtsPlayerLike;
}

export interface FlvAdapterOptions {
  /** Provide an already-imported `mpegts.js` default export. */
  mpegts?: MpegtsLike;
  /** Optional ESM module URL to dynamically load `mpegts.js` when not provided. */
  cdnUrl?: string;
  /** Configuration passed directly to `mpegts.createPlayer(source, config)`. */
  config?: Record<string, unknown>;
}

const DEFAULT_MPEGTS_CDN = 'https://cdn.jsdelivr.net/npm/mpegts.js@1/dist/mpegts.min.js';
const FLV_PATTERN = /\.(flv|f4v)(\?.*|#.*)?$/i;
const TS_PATTERN = /\.ts(\?.*|#.*)?$/i;

/**
 * Legacy & Live Stream Adapter — brings f4Player's original FLV/F4V heritage
 * into modern browsers via Media Source Extensions (mpegts.js), with zero Flash.
 */
export function createFlvAdapter(options: FlvAdapterOptions = {}): F4MediaAdapter {
  const instances = new WeakMap<HTMLVideoElement, MpegtsPlayerLike>();

  async function resolveMpegts(): Promise<MpegtsLike | null> {
    if (options.mpegts) return options.mpegts;
    const globalLib = (globalThis as { mpegts?: MpegtsLike }).mpegts;
    if (globalLib) return globalLib;

    const url = options.cdnUrl ?? DEFAULT_MPEGTS_CDN;
    const mod = (await import(/* @vite-ignore */ url)) as { default?: MpegtsLike };
    return mod.default ?? (globalThis as { mpegts?: MpegtsLike }).mpegts ?? null;
  }

  return {
    name: 'flv',
    canPlay(src: string): boolean {
      return FLV_PATTERN.test(src) || TS_PATTERN.test(src);
    },
    async attach(src: string, video: HTMLVideoElement, attachOpts?: F4AdapterAttachOptions): Promise<void> {
      this.detach(video);

      const lib = await resolveMpegts();
      if (!lib || !lib.isSupported()) {
        throw new Error('FLV/MPEG-TS playback is not supported in this browser.');
      }

      const type: 'flv' | 'mpegts' = TS_PATTERN.test(src) ? 'mpegts' : 'flv';
      const player = lib.createPlayer(
        {
          type,
          url: src,
          isLive: Boolean(attachOpts?.live),
        },
        {
          enableWorker: true,
          liveBufferLatencyChasing: Boolean(attachOpts?.live),
          ...options.config,
        }
      );

      instances.set(video, player);
      player.attachMediaElement(video);
      player.load();
    },
    detach(video: HTMLVideoElement): void {
      const existing = instances.get(video);
      if (existing) {
        try {
          existing.unload();
          existing.detachMediaElement();
          existing.destroy();
        } finally {
          instances.delete(video);
        }
      }
      video.removeAttribute('src');
      video.load();
    },
  };
}
