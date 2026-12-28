import type { F4MediaAdapter } from '../types.js';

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
