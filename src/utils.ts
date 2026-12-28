/**
 * Clamps a numeric value to the inclusive range `[min, max]`.
 */
export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/**
 * Formats a duration in seconds into `MM:SS` (or `H:MM:SS` when 1 hour or longer).
 * Returns `"00:00"` for non-finite or negative inputs.
 */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/**
 * Computes the buffered fraction in `[0, 1]` covering the current playback position.
 */
export function getBufferedRatio(video: HTMLVideoElement): number {
  const { duration, buffered, currentTime } = video;
  if (!Number.isFinite(duration) || duration <= 0 || buffered.length === 0) {
    return 0;
  }
  for (let i = buffered.length - 1; i >= 0; i--) {
    if (buffered.start(i) <= currentTime + 0.5) {
      return clamp(buffered.end(i) / duration, 0, 1);
    }
  }
  return clamp(buffered.end(buffered.length - 1) / duration, 0, 1);
}

/**
 * Determines whether the video element should be treated as a live stream.
 */
export function isLiveVideo(video: HTMLVideoElement, explicitLive: boolean): boolean {
  return explicitLive || video.duration === Number.POSITIVE_INFINITY;
}

/**
 * Returns the currently active fullscreen element across standard and WebKit APIs.
 */
export function getFullscreenElement(root: Document | ShadowRoot): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  return (
    (root as ShadowRoot).fullscreenElement ??
    document.fullscreenElement ??
    doc.webkitFullscreenElement ??
    null
  );
}

/**
 * Returns `true` when the browser supports Picture-in-Picture on the given video element.
 */
export function isPipSupported(video: HTMLVideoElement): boolean {
  return (
    typeof document !== 'undefined' &&
    'pictureInPictureEnabled' in document &&
    Boolean(document.pictureInPictureEnabled) &&
    typeof video.requestPictureInPicture === 'function'
  );
}
