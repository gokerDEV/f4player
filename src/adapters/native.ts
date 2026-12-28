import type { F4MediaAdapter } from '../types.js';

/**
 * Default HTML5 `<video>` media adapter used for native formats (MP4, WebM,
 * Ogg, and Safari native HLS) when no specialized streaming adapter matches.
 */
export const nativeAdapter: F4MediaAdapter = {
  name: 'native',
  canPlay(): boolean {
    return true;
  },
  attach(src: string, video: HTMLVideoElement): void {
    if (video.getAttribute('src') !== src) {
      video.src = src;
      video.load();
    }
  },
  detach(video: HTMLVideoElement): void {
    video.removeAttribute('src');
    video.load();
  },
};
