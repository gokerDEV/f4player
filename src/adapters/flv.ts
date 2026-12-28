/**
 * Optional lazy FLV / F4V / MPEG-TS streaming adapter for `<f4-player>`.
 *
 * Brings f4Player's original 2011 Flash FLV/F4V heritage into modern browsers
 * via Media Source Extensions (`mpegts.js`), without requiring Adobe Flash.
 *
 * @example
 * ```ts
 * import { F4PlayerElement } from "@goker/f4player";
 * import { createFlvAdapter } from "@goker/f4player/adapters/flv";
 *
 * F4PlayerElement.registerAdapter(createFlvAdapter());
 * ```
 *
 * @module
 */

import type { F4AdapterAttachOptions, F4MediaAdapter } from '../types.js';

/**
 * Minimal runtime shape of an `mpegts.js` player instance.
 */
export interface MpegtsPlayerLike {
  /** Binds the player to an HTML `<video>` element. */
  attachMediaElement(video: HTMLVideoElement): void;
  /** Starts loading and transmuxing the stream. */
  load(): void;
  /** Stops loading and resets buffered media. */
  unload(): void;
  /** Detaches the player from its `<video>` element. */
  detachMediaElement(): void;
  /** Releases worker and MediaSource resources. */
  destroy(): void;
}

/**
 * Minimal module shape compatible with `mpegts.js`.
 */
export interface MpegtsLike {
  /** Returns `true` when FLV/MPEG-TS MSE playback is supported. */
  isSupported(): boolean;
  /** Creates a new FLV or MPEG-TS player instance. */
  createPlayer(
    mediaDataSource: { type: 'flv' | 'mpegts'; url: string; isLive?: boolean },
    config?: Record<string, unknown>
  ): MpegtsPlayerLike;
}

/**
 * Configuration options for {@link createFlvAdapter}.
 */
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
 * Creates a lazy FLV / F4V / MPEG-TS {@link F4MediaAdapter} compatible with
 * {@link F4PlayerElement.registerAdapter} and {@link F4PlayerElement.use}.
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
