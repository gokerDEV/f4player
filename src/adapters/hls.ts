import type { F4AdapterAttachOptions, F4MediaAdapter } from '../types.js';

export interface HlsLikeInstance {
  loadSource(src: string): void;
  attachMedia(video: HTMLVideoElement): void;
  destroy(): void;
}

export interface HlsLikeConstructor {
  isSupported(): boolean;
  new (config?: Record<string, unknown>): HlsLikeInstance;
}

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
