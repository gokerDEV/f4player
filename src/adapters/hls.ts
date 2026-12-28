/**
 * Optional lazy HLS (`.m3u8`) streaming adapter for `<f4-player>`.
 *
 * Uses native HLS playback when the browser supports it (Safari / iOS) and
 * falls back to `hls.js` via a supplied constructor, global `Hls`, or lazy ESM
 * import so the core player stays zero-dependency.
 *
 * @example
 * ```ts
 * import { F4PlayerElement } from "@goker/f4player";
 * import { createHlsAdapter } from "@goker/f4player/adapters/hls";
 *
 * F4PlayerElement.registerAdapter(createHlsAdapter());
 * ```
 *
 * @module
 */

import type { F4AdapterAttachOptions, F4MediaAdapter } from '../types.js';

/**
 * Minimal runtime shape of an `hls.js` player instance.
 */
export interface HlsLikeInstance {
  /** Begins loading the specified `.m3u8` manifest URL. */
  loadSource(src: string): void;
  /** Binds the HLS instance to an HTML `<video>` element. */
  attachMedia(video: HTMLVideoElement): void;
  /** Releases network loaders and MediaSource resources. */
  destroy(): void;
}

/**
 * Minimal constructor shape compatible with `hls.js`.
 */
export interface HlsLikeConstructor {
  /** Returns `true` when Media Source Extensions are supported. */
  isSupported(): boolean;
  /** Instantiates a new HLS playback controller. */
  new (config?: Record<string, unknown>): HlsLikeInstance;
}

/**
 * Configuration options for {@link createHlsAdapter}.
 */
export interface HlsAdapterOptions {
  /** Provide an already-imported `Hls` constructor from `hls.js`. */
  Hls?: HlsLikeConstructor;
  /** Optional ESM module URL to dynamically load `hls.js` when not provided. */
  cdnUrl?: string;
  /** Configuration passed directly to `new Hls(config)`. */
  config?: Record<string, unknown>;
}

const DEFAULT_HLS_CDN = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.mjs';
const HLS_PATTERN = /\.m3u8(\?.*|#.*)?$/i;

/**
 * Creates a lazy HLS (`.m3u8`) {@link F4MediaAdapter} compatible with
 * {@link F4PlayerElement.registerAdapter} and {@link F4PlayerElement.use}.
 */
export function createHlsAdapter(options: HlsAdapterOptions = {}): F4MediaAdapter {
  const instances = new WeakMap<HTMLVideoElement, HlsLikeInstance>();

  async function resolveHls(): Promise<HlsLikeConstructor | null> {
    if (options.Hls) return options.Hls;
    const globalHls = (globalThis as { Hls?: HlsLikeConstructor }).Hls;
    if (globalHls) return globalHls;
    const url = options.cdnUrl ?? DEFAULT_HLS_CDN;
    const mod = (await import(/* @vite-ignore */ url)) as { default?: HlsLikeConstructor; Hls?: HlsLikeConstructor };
    return mod.default ?? mod.Hls ?? null;
  }

  return {
    name: 'hls',
    canPlay(src: string): boolean {
      return HLS_PATTERN.test(src);
    },
    async attach(src: string, video: HTMLVideoElement, attachOpts?: F4AdapterAttachOptions): Promise<void> {
      this.detach(video);

      // Prefer native HLS playback (Safari / iOS) when available
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src;
        return;
      }

      const HlsCtor = await resolveHls();
      if (!HlsCtor || !HlsCtor.isSupported()) {
        throw new Error('HLS playback is not supported in this browser.');
      }

      const hls = new HlsCtor({
        lowLatencyMode: Boolean(attachOpts?.live),
        ...options.config,
      });
      instances.set(video, hls);
      hls.loadSource(src);
      hls.attachMedia(video);
    },
    detach(video: HTMLVideoElement): void {
      const existing = instances.get(video);
      if (existing) {
        existing.destroy();
        instances.delete(video);
      }
      video.removeAttribute('src');
      video.load();
    },
  };
}
