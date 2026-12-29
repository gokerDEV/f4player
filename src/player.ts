import { nativeAdapter } from './adapters/native.js';
import { ICONS } from './icons.js';
import { applyPlayerStyles } from './styles.js';
import { getPlayerTemplate } from './template.js';
import type {
  F4ErrorDetail,
  F4MediaAdapter,
  F4PlayerEventMap,
  F4PlayerInfo,
  F4PlayerState,
  F4SkinName,
} from './types.js';
import {
  clamp,
  formatTime,
  getBufferedRatio,
  getFullscreenElement,
  isLiveVideo,
  isPipSupported,
} from './utils.js';

const PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
const CONTROLS_HIDE_DELAY = 2400;

const BaseHTMLElement = (
  typeof HTMLElement !== 'undefined' ? HTMLElement : (class {} as unknown as typeof HTMLElement)
);

const ALL_STATES: readonly F4PlayerState[] = [
  'idle',
  'loading',
  'playing',
  'paused',
  'buffering',
  'ended',
  'error',
];

/**
 * Zero-dependency HTML5 video player Custom Element (`<f4-player>`).
 *
 * Encapsulates styles and controls in an open Shadow DOM, exposes CSS custom
 * properties for theming, and supports pluggable streaming adapters (HLS, FLV).
 */
export class F4PlayerElement extends BaseHTMLElement {
  /** HTML attributes observed by the custom element lifecycle. */
  static readonly observedAttributes = [
    'src',
    'poster',
    'skin',
    'autoplay',
    'muted',
    'loop',
    'preload',
    'live',
    'controls',
    'crossorigin',
    'playbackrate',
    'volume',
    'hide-delay',
  ] as const;

  static #globalAdapters: F4MediaAdapter[] = [];

  /** Registers a global media adapter shared across all `<f4-player>` instances. */
  static registerAdapter(adapter: F4MediaAdapter): void {
    F4PlayerElement.#globalAdapters = [
      adapter,
      ...F4PlayerElement.#globalAdapters.filter((a) => a.name !== adapter.name),
    ];
  }

  /** Removes all globally registered media adapters. */
  static clearAdapters(): void {
    F4PlayerElement.#globalAdapters = [];
  }

  #internals: ElementInternals | null = null;
  #abort: AbortController | null = null;
  #hideTimer: ReturnType<typeof setTimeout> | null = null;
  #adapters: F4MediaAdapter[] = [];
  #activeAdapter: F4MediaAdapter = nativeAdapter;
  #attachedSrc = '';
  #state: F4PlayerState = 'idle';
  #scrubbing = false;
  #hoveringSeek = false;
  #hoveringControls = false;
  #controlsHidden = false;
  #volCache = 1;
  #initialized = false;

  #stage!: HTMLDivElement;
  #video!: HTMLVideoElement;
  #bigPlayBtn!: HTMLButtonElement;
  #spinner!: HTMLDivElement;
  #errorBanner!: HTMLDivElement;
  #controlsEl!: HTMLDivElement;
  #seekWrap!: HTMLDivElement;
  #seekTip!: HTMLSpanElement;
  #seekInput!: HTMLInputElement;
  #playBtn!: HTMLButtonElement;
  #muteBtn!: HTMLButtonElement;
  #volInput!: HTMLInputElement;
  #timeEl!: HTMLSpanElement;
  #liveBadge!: HTMLSpanElement;
  #rateBtn!: HTMLButtonElement;
  #ccBtn!: HTMLButtonElement;
  #pipBtn!: HTMLButtonElement;
  #fsBtn!: HTMLButtonElement;
  #slot!: HTMLSlotElement;

  /** Initializes the open Shadow DOM, styles, and internal UI references. */
  constructor() {
    super();
    if (typeof this.attachInternals === 'function') {
      try {
        this.#internals = this.attachInternals();
        this.#internals.role = 'region';
        this.#internals.ariaLabel = 'Video player';
      } catch {
        this.#internals = null;
      }
    }

    const root = this.attachShadow({ mode: 'open' });
    applyPlayerStyles(root);
    root.append(getPlayerTemplate().content.cloneNode(true));

    const q = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
    this.#stage = q('.stage');
    this.#video = q('video');
    this.#bigPlayBtn = q('.big-play');
    this.#spinner = q('.spinner');
    this.#errorBanner = q('.error-banner');
    this.#controlsEl = q('.controls');
    this.#seekWrap = q('.seek-wrap');
    this.#seekTip = q('.seek-tip');
    this.#seekInput = q('.seek');
    this.#playBtn = q('.play-btn');
    this.#muteBtn = q('.mute-btn');
    this.#volInput = q('.vol');
    this.#timeEl = q('.time');
    this.#liveBadge = q('.live-badge');
    this.#rateBtn = q('.rate-btn');
    this.#ccBtn = q('.cc-btn');
    this.#pipBtn = q('.pip-btn');
    this.#fsBtn = q('.fs-btn');
    this.#slot = q('slot');
  }

  // ── Lifecycle ──────────────────────────────────────────────────────────────

  /** Custom element lifecycle callback invoked when inserted into the DOM. */
  connectedCallback(): void {
    if (!this.hasAttribute('tabindex')) {
      this.#stage.tabIndex = 0;
    }

    if (this.#abort) return;
    this.#abort = new AbortController();
    const { signal } = this.#abort;

    this.#bindVideoEvents(signal);
    this.#bindUiEvents(signal);
    this.#bindDocumentEvents(signal);
    this.#syncSlottedMedia();
    this.#syncAllAttributes();
    this.#updatePipVisibility();
    this.#syncVolumeUI();
    this.#syncRateUI();
    this.#syncFullscreenUI();
    this.#syncStateClasses();

    if (!this.#initialized) {
      this.#initialized = true;
      this.#emit('f4:ready', this.getInfo());
    }
  }

  /** Preserves playback and listeners when relocated via `Node.moveBefore()`. */
  connectedMoveCallback(): void {
    // Preserve active media playback and listeners when relocated via Node.moveBefore()
  }

  /** Custom element lifecycle callback invoked when removed from the DOM. */
  disconnectedCallback(): void {
    this.#clearHideTimer();
    this.#abort?.abort();
    this.#abort = null;
  }

  /** Custom element lifecycle callback invoked when an observed attribute changes. */
  attributeChangedCallback(name: string, oldVal: string | null, newVal: string | null): void {
    if (oldVal !== newVal) this.#applyAttr(name, newVal);
  }

  #applyAttr(name: string, val: string | null): void {
    switch (name) {
      case 'src':
        if (this.isConnected) void this.#loadSource(val ?? '');
        break;
      case 'poster':
        if (val) this.#video.setAttribute('poster', val);
        else this.#video.removeAttribute('poster');
        break;
      case 'autoplay':
        this.#video.autoplay = val !== null;
        break;
      case 'muted':
        this.#video.muted = val !== null;
        this.#syncVolumeUI();
        break;
      case 'loop':
        this.#video.loop = val !== null;
        break;
      case 'preload':
        this.#video.preload = (val as '' | 'none' | 'metadata' | 'auto') || 'metadata';
        break;
      case 'crossorigin':
        if (val === null) this.#video.removeAttribute('crossorigin');
        else this.#video.crossOrigin = val;
        break;
      case 'controls':
        this.#syncControlsVisibilityMode();
        break;
      case 'live':
        this.#syncLiveUI();
        break;
      case 'playbackrate':
        if (val !== null) this.setPlaybackRate(Number(val));
        break;
      case 'volume':
        if (val !== null) this.#applyVolume(Number(val), false);
        break;
    }
  }

  // ── Reflected Properties ───────────────────────────────────────────────────

  /** Media source URL reflected from the `src` attribute. */
  get src(): string {
    return this.getAttribute('src') ?? '';
  }
  set src(value: string) {
    if (value) this.setAttribute('src', value);
    else this.removeAttribute('src');
  }

  /** Poster image URL reflected from the `poster` attribute. */
  get poster(): string {
    return this.getAttribute('poster') ?? '';
  }
  set poster(value: string) {
    if (value) this.setAttribute('poster', value);
    else this.removeAttribute('poster');
  }

  /** Active visual skin name (`modern`, `compact`, `minimal`, or `classic-2011`). */
  get skin(): F4SkinName {
    return (this.getAttribute('skin') as F4SkinName) || 'modern';
  }
  set skin(value: F4SkinName) {
    if (value) this.setAttribute('skin', value);
    else this.removeAttribute('skin');
  }

  /** Whether playback starts automatically once ready. */
  get autoplay(): boolean {
    return this.hasAttribute('autoplay');
  }
  set autoplay(on: boolean) {
    this.toggleAttribute('autoplay', Boolean(on));
  }

  /** Whether audio output is currently muted. */
  get muted(): boolean {
    return this.#video.muted;
  }
  set muted(on: boolean) {
    this.#video.muted = Boolean(on);
    this.toggleAttribute('muted', Boolean(on));
    this.#syncVolumeUI();
  }

  /** Whether playback loops automatically at the end of the video. */
  get loop(): boolean {
    return this.hasAttribute('loop');
  }
  set loop(on: boolean) {
    this.toggleAttribute('loop', Boolean(on));
  }

  /** Whether the active media is treated as a live stream. */
  get live(): boolean {
    return isLiveVideo(this.#video, this.hasAttribute('live'));
  }
  set live(on: boolean) {
    this.toggleAttribute('live', Boolean(on));
  }

  /** Inactivity timeout in milliseconds before the bottom control bar hides during playback (`0` disables auto-hide). Defaults to `2400`. */
  get hideDelay(): number {
    const raw = this.getAttribute('hide-delay');
    if (raw === null) return CONTROLS_HIDE_DELAY;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : CONTROLS_HIDE_DELAY;
  }
  set hideDelay(ms: number) {
    this.setAttribute('hide-delay', String(Math.max(0, Math.round(ms))));
  }

  /** Whether built-in player controls are enabled (`false` when `controls="false"`). */
  get controls(): boolean {
    return this.getAttribute('controls') !== 'false';
  }
  set controls(on: boolean) {
    if (on) this.removeAttribute('controls');
    else this.setAttribute('controls', 'false');
  }

  /** Audio volume level clamped to `[0, 1]`. */
  get volume(): number {
    return this.#video.volume;
  }
  set volume(value: number) {
    this.setVolume(value);
  }

  /** Playback speed multiplier clamped to `[0.25, 4]`. */
  get playbackRate(): number {
    return this.#video.playbackRate;
  }
  set playbackRate(value: number) {
    this.setPlaybackRate(value);
  }

  /** Current playback position in seconds. */
  get currentTime(): number {
    return this.#video.currentTime;
  }
  set currentTime(value: number) {
    this.seek(value);
  }

  /** Total media duration in seconds (`0` when unknown or live). */
  get duration(): number {
    return Number.isFinite(this.#video.duration) ? this.#video.duration : 0;
  }

  /** Whether the underlying `<video>` element is currently paused. */
  get paused(): boolean {
    return this.#video.paused;
  }

  /** Current high-level {@link F4PlayerState}. */
  get state(): F4PlayerState {
    return this.#state;
  }

  /** Direct reference to the internal `<video>` element inside the Shadow DOM. */
  get video(): HTMLVideoElement {
    return this.#video;
  }

  // ── Public Player API (modernized from f4.PlayerInterface) ─────────────────

  /** Attaches a per-instance media adapter and reloads the source if it matches. */
  use(adapter: F4MediaAdapter): this {
    this.#adapters = [adapter, ...this.#adapters.filter((a) => a.name !== adapter.name)];
    if (this.src && adapter.canPlay(this.src, this.#video)) {
      this.#attachedSrc = '';
      void this.#loadSource(this.src);
    }
    return this;
  }

  /** Starts or resumes playback, returning `true` if playback began successfully. */
  async play(): Promise<boolean> {
    this.#clearError();
    try {
      await this.#video.play();
      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return false;
      }
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.#setState('paused');
        return false;
      }
      this.#reportError(0, err instanceof Error ? err.message : 'Unable to start playback');
      return false;
    }
  }

  /** Pauses active playback. */
  pause(): void {
    this.#video.pause();
  }

  /** Toggles between playing and paused states. */
  async togglePlay(): Promise<boolean> {
    if (this.#video.paused || this.#video.ended) {
      return this.play();
    }
    this.pause();
    return false;
  }

  /** Pauses playback, resets `currentTime` to `0`, and returns to the `idle` state. */
  stop(): void {
    if (!this.#video.paused) {
      this.#video.pause();
    }
    this.#video.currentTime = 0;
    this.#setState('idle');
    this.#syncTimeUI();
    this.#showControls(false);
  }

  /** Detaches the active streaming adapter and cleans up player timers. */
  destroy(): void {
    this.#clearHideTimer();
    this.#activeAdapter.detach(this.#video);
    this.#activeAdapter = nativeAdapter;
    this.#attachedSrc = '';
    this.#setState('idle');
  }

  /** Seeks playback to an absolute timestamp in seconds, clamped to `[0, duration]`. */
  seek(seconds: number): number {
    const dur = this.#video.duration;
    if (!Number.isFinite(dur) || dur <= 0) return this.#video.currentTime;
    const target = clamp(seconds, 0, dur);
    this.#video.currentTime = target;
    this.#syncTimeUI();
    return target;
  }

  /** Seeks playback relative to the current timestamp by `deltaSeconds`. */
  seekBy(deltaSeconds: number): number {
    return this.seek(this.#video.currentTime + deltaSeconds);
  }

  /** Pauses playback and steps forward or backward by a given frame count. */
  stepFrame(frames = 1, fps = 30): number {
    if (!this.#video.paused) this.pause();
    return this.seekBy(frames / fps);
  }

  /** Sets the audio volume in `[0, 1]` and unmutes when setting an audible level. */
  setVolume(value: number): number {
    return this.#applyVolume(value, true);
  }

  #applyVolume(value: number, unmuteIfAudible: boolean): number {
    const vol = clamp(value, 0, 1);
    this.#video.volume = vol;
    if (unmuteIfAudible && vol > 0 && this.#video.muted) {
      this.#video.muted = false;
    }
    if (vol > 0) this.#volCache = vol;
    this.#syncVolumeUI();
    return vol;
  }

  /** Toggles muted state and restores the previous audible volume when unmuting. */
  toggleMute(): boolean {
    if (this.#video.muted || this.#video.volume === 0) {
      this.#video.muted = false;
      if (this.#video.volume === 0) {
        this.#video.volume = this.#volCache > 0 ? this.#volCache : 1;
      }
    } else {
      this.#volCache = this.#video.volume;
      this.#video.muted = true;
    }
    this.#syncVolumeUI();
    return this.#video.muted;
  }

  /** Sets the playback speed multiplier, clamped to `[0.25, 4]`. */
  setPlaybackRate(rate: number): number {
    const safeRate = clamp(rate, 0.25, 4);
    this.#video.playbackRate = safeRate;
    this.#syncRateUI();
    return safeRate;
  }

  /** Enters or exits fullscreen mode, returning the resulting fullscreen state. */
  async toggleFullscreen(): Promise<boolean> {
    const root = this.shadowRoot ?? document;
    const active = getFullscreenElement(root);
    try {
      if (active) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else {
          const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> };
          await doc.webkitExitFullscreen?.();
        }
        return false;
      }
      if (this.requestFullscreen) {
        await this.requestFullscreen();
        return true;
      }
      const el = this.#video as HTMLVideoElement & { webkitEnterFullscreen?: () => void };
      if (typeof el.webkitEnterFullscreen === 'function') {
        el.webkitEnterFullscreen();
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  /** Enters or exits Picture-in-Picture mode when supported by the browser. */
  async togglePip(): Promise<boolean> {
    if (!isPipSupported(this.#video)) return false;
    try {
      if (document.pictureInPictureElement === this.#video) {
        await document.exitPictureInPicture();
        return false;
      }
      await this.#video.requestPictureInPicture();
      return true;
    } catch {
      return false;
    }
  }

  /** Toggles visibility of the first subtitle or caption `TextTrack`. */
  toggleCaptions(): boolean {
    const tracks = Array.from(this.#video.textTracks).filter(
      (t) => t.kind === 'subtitles' || t.kind === 'captions'
    );
    if (tracks.length === 0) return false;
    const showing = tracks.some((t) => t.mode === 'showing');
    for (const track of tracks) {
      track.mode = 'disabled';
    }
    if (!showing && tracks[0]) {
      tracks[0].mode = 'showing';
    }
    this.#syncCaptionsUI();
    return !showing;
  }

  /** Captures the current video frame into an image `Blob` (defaults to PNG). */
  async snapshot(type = 'image/png', quality?: number): Promise<Blob | null> {
    const w = this.#video.videoWidth;
    const h = this.#video.videoHeight;
    if (!w || !h) return null;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(this.#video, 0, 0, w, h);
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
  }

  /** Returns a fresh {@link F4PlayerInfo} snapshot of the player's current state. */
  getInfo(): F4PlayerInfo {
    const dur = this.duration;
    const cur = this.#video.currentTime || 0;
    const progress = dur > 0 ? clamp(cur / dur, 0, 1) : 0;
    const fsEl = this.shadowRoot ? getFullscreenElement(this.shadowRoot) : null;
    return {
      width: this.#video.videoWidth || 0,
      height: this.#video.videoHeight || 0,
      duration: dur,
      currentTime: cur,
      buffered: getBufferedRatio(this.#video),
      progress,
      volume: this.#video.volume,
      muted: this.#video.muted,
      playbackRate: this.#video.playbackRate,
      playing: !this.#video.paused && !this.#video.ended,
      paused: this.#video.paused,
      ended: this.#video.ended,
      buffering: this.#state === 'buffering',
      fullscreen: fsEl === this || fsEl === this.#video,
      pip: typeof document !== 'undefined' && document.pictureInPictureElement === this.#video,
      live: this.live,
      state: this.#state,
      src: this.src || this.#video.currentSrc || '',
      adapter: this.#activeAdapter.name,
    };
  }

  // ── Media & Adapter Loading ────────────────────────────────────────────────

  async #loadSource(src: string): Promise<void> {
    if (!src) {
      if (this.#attachedSrc) {
        this.#activeAdapter.detach(this.#video);
        this.#activeAdapter = nativeAdapter;
        this.#attachedSrc = '';
      }
      this.#setState('idle');
      return;
    }

    if (src === this.#attachedSrc) return;
    this.#clearError();
    this.#setState('loading');

    const candidates = [...this.#adapters, ...F4PlayerElement.#globalAdapters, nativeAdapter];
    const nextAdapter = candidates.find((a) => a.canPlay(src, this.#video)) ?? nativeAdapter;

    if (nextAdapter === nativeAdapter && /^rtmps?:\/\//i.test(src)) {
      this.#reportError(
        4,
        'RTMP streams are not supported natively in HTML5 browsers. Transmux to HLS (.m3u8) or HTTP-FLV (.flv) and attach an adapter.'
      );
      return;
    }

    if (this.#attachedSrc && this.#activeAdapter !== nextAdapter) {
      this.#activeAdapter.detach(this.#video);
    }

    this.#activeAdapter = nextAdapter;
    this.#attachedSrc = src;
    this.#emit('f4:adapter', { name: nextAdapter.name, src });

    try {
      await nextAdapter.attach(src, this.#video, { live: this.hasAttribute('live') });
      this.#setState(this.#video.paused ? 'idle' : 'playing');
      this.#syncPlayButtonUI();
      this.#syncTimeUI();
      this.#showControls(false);
    } catch (err) {
      this.#reportError(4, err instanceof Error ? err.message : `Failed to load ${src}`);
    }
  }

  #syncAllAttributes(): void {
    for (const attr of F4PlayerElement.observedAttributes) {
      if (attr !== 'src') this.#applyAttr(attr, this.getAttribute(attr));
    }
    const src = this.getAttribute('src');
    if (src) void this.#loadSource(src);
  }

  #syncSlottedMedia(): void {
    const assigned = this.#slot.assignedElements();
    const sources = assigned.filter((el): el is HTMLSourceElement => el.tagName === 'SOURCE');
    const tracks = assigned.filter((el): el is HTMLTrackElement => el.tagName === 'TRACK');

    // Sync <track> elements into internal <video>
    for (const old of Array.from(this.#video.querySelectorAll('track[data-f4-cloned]'))) {
      old.remove();
    }
    for (const track of tracks) {
      const clone = track.cloneNode(true) as HTMLTrackElement;
      clone.dataset.f4Cloned = '1';
      this.#video.append(clone);
    }

    // If no src attribute, use slotted <source> elements
    if (!this.hasAttribute('src') && sources.length > 0) {
      for (const old of Array.from(this.#video.querySelectorAll('source[data-f4-cloned]'))) {
        old.remove();
      }
      for (const source of sources) {
        const clone = source.cloneNode(true) as HTMLSourceElement;
        clone.dataset.f4Cloned = '1';
        this.#video.append(clone);
      }
      this.#video.load();
    }

    this.#syncCaptionsUI();
  }

  // ── Event Binding ──────────────────────────────────────────────────────────

  #bindVideoEvents(signal: AbortSignal): void {
    const v = this.#video;
    const on = (ev: string, fn: EventListener) => v.addEventListener(ev, fn, { signal });

    on('loadedmetadata', () => {
      this.#syncLiveUI();
      this.#syncTimeUI();
      this.#syncCaptionsUI();
    });
    on('play', () => {
      this.#clearError();
      this.#setState('playing');
      this.#syncPlayButtonUI();
      this.#scheduleControlsHide();
      this.#setupMediaSession();
      this.#emit('f4:play', this.getInfo());
    });
    on('playing', () => {
      this.#setState('playing');
      this.#syncPlayButtonUI();
      this.#scheduleControlsHide();
    });
    on('pause', () => {
      if (!v.ended && this.#state !== 'idle') this.#setState('paused');
      this.#syncPlayButtonUI();
      this.#showControls(false);
      this.#emit('f4:pause', this.getInfo());
    });
    on('waiting', () => {
      this.#setState('buffering');
      this.#showControls(false);
    });
    on('canplay', () => {
      if (this.#state === 'buffering' || this.#state === 'loading') {
        this.#setState(v.paused ? 'idle' : 'playing');
      }
    });
    on('ended', () => {
      this.#setState('ended');
      this.#syncPlayButtonUI();
      this.#showControls(false);
      this.#emit('f4:ended', this.getInfo());
    });
    on('timeupdate', () => {
      if (!this.#scrubbing) this.#syncTimeUI();
      this.#emit('f4:timeupdate', this.getInfo());
    });
    on('progress', () => {
      this.#syncBufferedUI();
      this.#emit('f4:progress', this.getInfo());
    });
    on('volumechange', () => {
      this.#syncVolumeUI();
      this.#emit('f4:volumechange', this.getInfo());
    });
    on('ratechange', () => {
      this.#syncRateUI();
      this.#emit('f4:ratechange', this.getInfo());
    });
    on('enterpictureinpicture', () => {
      this.#syncStateClasses();
      this.#emit('f4:pipchange', this.getInfo());
    });
    on('leavepictureinpicture', () => {
      this.#syncStateClasses();
      this.#emit('f4:pipchange', this.getInfo());
    });
    on('error', () => {
      const err = v.error;
      const code = err?.code ?? 0;
      const msgs = [
        'Playback error.',
        'Playback aborted.',
        'Network error while loading media.',
        'Media decoding failed.',
        'Media format or source not supported.',
      ];
      this.#reportError(code, err?.message || msgs[code] || msgs[0]!);
    });
  }

  #bindUiEvents(signal: AbortSignal): void {
    const on = (el: EventTarget, ev: string, fn: EventListener) =>
      el.addEventListener(ev, fn, { signal });

    on(this.#slot, 'slotchange', () => this.#syncSlottedMedia());
    on(this.#bigPlayBtn, 'click', () => void this.togglePlay());
    on(this.#playBtn, 'click', () => void this.togglePlay());
    on(this.#muteBtn, 'click', () => this.toggleMute());
    on(this.#fsBtn, 'click', () => void this.toggleFullscreen());
    on(this.#pipBtn, 'click', () => void this.togglePip());
    on(this.#ccBtn, 'click', () => this.toggleCaptions());
    on(this.#rateBtn, 'click', () => {
      const idx = PLAYBACK_RATES.findIndex((r) => Math.abs(r - this.#video.playbackRate) < 0.01);
      this.setPlaybackRate(PLAYBACK_RATES[(idx + 1) % PLAYBACK_RATES.length] ?? 1);
    });
    on(this.#video, 'click', () => void this.togglePlay());
    on(this.#video, 'dblclick', () => void this.toggleFullscreen());

    const startScrub = () => {
      this.#scrubbing = true;
      this.#seekWrap.classList.add('is-scrubbing');
      this.#showControls(false);
    };
    const endScrub = () => {
      if (!this.#scrubbing) return;
      this.#scrubbing = false;
      this.#seekWrap.classList.remove('is-scrubbing');
      if (this.duration > 0) this.seek((Number(this.#seekInput.value) / 1000) * this.duration);
      this.#scheduleControlsHide();
    };

    on(this.#seekInput, 'pointerdown', startScrub);
    on(this.#seekInput, 'pointerup', endScrub);
    on(this.#seekInput, 'change', endScrub);
    on(this.#seekInput, 'input', () => {
      const ratio = clamp(Number(this.#seekInput.value) / 1000, 0, 1);
      const dur = this.duration;
      const preview = ratio * dur;
      this.#seekInput.style.setProperty('--slider-progress', `${(ratio * 100).toFixed(2)}%`);
      this.#seekInput.setAttribute('aria-valuetext', `${formatTime(preview)} of ${formatTime(dur)}`);
      this.#seekTip.textContent = formatTime(preview);
      this.#seekTip.style.setProperty('--_tip-x', `${clamp(ratio * 100, 6, 94)}%`);
      if (!this.#scrubbing && dur > 0) this.seek(preview);
    });
    on(this.#seekWrap, 'pointerenter', () => {
      this.#hoveringSeek = true;
    });
    on(this.#seekWrap, 'pointerleave', () => {
      this.#hoveringSeek = false;
      this.#seekTip.style.removeProperty('--_tip-x');
      this.#seekTip.textContent = formatTime(this.#video.currentTime || 0);
    });
    on(this.#seekWrap, 'pointermove', (ev) => {
      const e = ev as PointerEvent;
      const rect = this.#seekInput.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      this.#seekTip.textContent = formatTime(ratio * this.duration);
      this.#seekTip.style.setProperty('--_tip-x', `${clamp(ratio * 100, 6, 94)}%`);
    });

    on(this.#volInput, 'input', () => this.setVolume(clamp(Number(this.#volInput.value) / 100, 0, 1)));
    on(this.#stage, 'pointermove', () => this.#showControls(true));
    on(this.#stage, 'pointerdown', () => this.#showControls(true));
    on(this.#stage, 'pointerleave', () => {
      this.#hoveringControls = false;
      this.#scheduleControlsHide();
    });
    on(this.#controlsEl, 'pointerenter', () => {
      this.#hoveringControls = true;
      this.#showControls(false);
    });
    on(this.#controlsEl, 'pointerleave', () => {
      this.#hoveringControls = false;
      this.#scheduleControlsHide();
    });
    on(this.#stage, 'focusin', () => this.#showControls(false));
    on(this.#stage, 'focusout', () => this.#scheduleControlsHide());
    on(this.#stage, 'keydown', (e) => this.#onKeyDown(e as KeyboardEvent));
  }

  #bindDocumentEvents(signal: AbortSignal): void {
    const onFsChange = () => {
      this.#syncFullscreenUI();
      this.#syncStateClasses();
      this.#emit('f4:fullscreenchange', this.getInfo());
    };
    document.addEventListener('fullscreenchange', onFsChange, { signal });
    document.addEventListener('webkitfullscreenchange', onFsChange, { signal });
  }

  #onKeyDown(e: KeyboardEvent): void {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const target = e.target as HTMLElement | null;
    const isRange = target?.tagName === 'INPUT';

    switch (e.key) {
      case ' ':
      case 'k':
      case 'K':
        if (target?.tagName === 'BUTTON' && e.key === ' ') return;
        e.preventDefault();
        void this.togglePlay();
        break;
      case 'm':
      case 'M':
        e.preventDefault();
        this.toggleMute();
        break;
      case 'f':
      case 'F':
        e.preventDefault();
        void this.toggleFullscreen();
        break;
      case 'p':
      case 'P':
        e.preventDefault();
        void this.togglePip();
        break;
      case 'c':
      case 'C':
        e.preventDefault();
        this.toggleCaptions();
        break;
      case 'ArrowLeft':
        if (isRange) return;
        e.preventDefault();
        this.seekBy(-5);
        break;
      case 'ArrowRight':
        if (isRange) return;
        e.preventDefault();
        this.seekBy(5);
        break;
      case 'j':
      case 'J':
        e.preventDefault();
        this.seekBy(-10);
        break;
      case 'l':
      case 'L':
        e.preventDefault();
        this.seekBy(10);
        break;
      case 'ArrowUp':
        if (isRange) return;
        e.preventDefault();
        this.setVolume(this.#video.volume + 0.1);
        break;
      case 'ArrowDown':
        if (isRange) return;
        e.preventDefault();
        this.setVolume(this.#video.volume - 0.1);
        break;
      case ',':
        e.preventDefault();
        this.stepFrame(-1);
        break;
      case '.':
        e.preventDefault();
        this.stepFrame(1);
        break;
      case '<':
        e.preventDefault();
        this.setPlaybackRate(this.#video.playbackRate - 0.25);
        break;
      case '>':
        e.preventDefault();
        this.setPlaybackRate(this.#video.playbackRate + 0.25);
        break;
      default:
        if (e.key >= '0' && e.key <= '9' && !isRange) {
          e.preventDefault();
          const pct = Number(e.key) / 10;
          this.seek(this.duration * pct);
        }
        break;
    }
    this.#showControls(true);
  }

  // ── UI Synchronization ─────────────────────────────────────────────────────

  #setState(next: F4PlayerState): void {
    if (this.#state === next) return;
    const previous = this.#state;
    this.#state = next;
    this.#syncStateClasses();
    this.#emit('f4:statechange', { state: next, previous, info: this.getInfo() });
  }

  #syncStateClasses(): void {
    const s = this.#stage;
    for (const st of ALL_STATES) {
      s.classList.toggle(`is-${st}`, this.#state === st);
      this.#setCustomState(st, this.#state === st);
    }

    const muted = this.#video.muted || this.#video.volume === 0;
    const live = this.live;
    const fsEl = this.shadowRoot ? getFullscreenElement(this.shadowRoot) : null;
    const fullscreen = fsEl === this || fsEl === this.#video;
    const pip = typeof document !== 'undefined' && document.pictureInPictureElement === this.#video;

    s.classList.toggle('is-muted', muted);
    s.classList.toggle('is-live', live);
    s.classList.toggle('is-fullscreen', fullscreen);
    s.classList.toggle('is-pip', pip);
    s.classList.toggle('is-controls-hidden', this.#controlsHidden);

    this.#setCustomState('muted', muted);
    this.#setCustomState('live', live);
    this.#setCustomState('fullscreen', fullscreen);
    this.#setCustomState('pip', pip);

    this.#spinner.hidden = this.#state !== 'buffering';
    if (this.#internals) {
      try {
        this.#internals.ariaBusy = this.#state === 'buffering' ? 'true' : 'false';
      } catch {
        // Ignore if unsupported
      }
    }
  }

  #setCustomState(name: string, active: boolean): void {
    const states = this.#internals?.states;
    if (!states) return;
    try {
      if (active) states.add(name);
      else states.delete(name);
    } catch {
      // Ignore in environments with limited CustomStateSet support
    }
  }

  #syncPlayButtonUI(): void {
    const playing = !this.#video.paused && !this.#video.ended;
    if (this.#video.ended) {
      this.#playBtn.innerHTML = ICONS.replay;
      this.#playBtn.setAttribute('aria-label', 'Replay');
      this.#bigPlayBtn.setAttribute('aria-label', 'Replay video');
    } else if (playing) {
      this.#playBtn.innerHTML = ICONS.pause;
      this.#playBtn.setAttribute('aria-label', 'Pause');
    } else {
      this.#playBtn.innerHTML = ICONS.play;
      this.#playBtn.setAttribute('aria-label', 'Play');
      this.#bigPlayBtn.setAttribute('aria-label', 'Play video');
    }
  }

  #syncTimeUI(): void {
    const dur = this.duration;
    const cur = this.#video.currentTime || 0;
    const ratio = dur > 0 ? clamp(cur / dur, 0, 1) : 0;
    this.#seekInput.value = String(Math.round(ratio * 1000));
    this.#seekInput.style.setProperty('--slider-progress', `${(ratio * 100).toFixed(2)}%`);
    this.#seekWrap.style.setProperty('--_play-x', `${clamp(ratio * 100, 5, 95).toFixed(2)}%`);
    if (!this.#hoveringSeek && !this.#scrubbing) {
      this.#seekTip.textContent = formatTime(cur);
    }
    this.#seekInput.setAttribute('aria-valuetext', `${formatTime(cur)} of ${formatTime(dur)}`);
    this.#timeEl.textContent = this.live
      ? formatTime(cur)
      : `${formatTime(cur)} / ${formatTime(dur)}`;
    this.#syncBufferedUI();
  }

  #syncBufferedUI(): void {
    const bufferedPct = (getBufferedRatio(this.#video) * 100).toFixed(2);
    this.#seekInput.style.setProperty('--slider-buffered', `${bufferedPct}%`);
  }

  #syncVolumeUI(): void {
    const effectiveVol = this.#video.muted ? 0 : this.#video.volume;
    const pct = Math.round(effectiveVol * 100);
    this.#volInput.value = String(pct);
    this.#volInput.style.setProperty('--slider-progress', `${pct}%`);
    this.#volInput.setAttribute('aria-valuetext', `${pct}%`);

    if (pct === 0) {
      this.#muteBtn.innerHTML = ICONS.volumeMuted;
      this.#muteBtn.setAttribute('aria-label', 'Unmute');
    } else if (pct < 50) {
      this.#muteBtn.innerHTML = ICONS.volumeLow;
      this.#muteBtn.setAttribute('aria-label', 'Mute');
    } else {
      this.#muteBtn.innerHTML = ICONS.volumeHigh;
      this.#muteBtn.setAttribute('aria-label', 'Mute');
    }
    this.#syncStateClasses();
  }

  #syncRateUI(): void {
    const r = Number(this.#video.playbackRate.toFixed(2));
    this.#rateBtn.textContent = `${r}x`;
    this.#rateBtn.setAttribute('aria-label', `Playback speed ${r}x`);
  }

  #syncFullscreenUI(): void {
    const fsEl = this.shadowRoot ? getFullscreenElement(this.shadowRoot) : null;
    const isFs = fsEl === this || fsEl === this.#video;
    this.#fsBtn.innerHTML = isFs ? ICONS.fsExit : ICONS.fsEnter;
    this.#fsBtn.setAttribute('aria-label', isFs ? 'Exit fullscreen' : 'Enter fullscreen');
  }

  #syncCaptionsUI(): void {
    const tracks = Array.from(this.#video.textTracks).filter(
      (t) => t.kind === 'subtitles' || t.kind === 'captions'
    );
    this.#ccBtn.hidden = tracks.length === 0;
    const active = tracks.some((t) => t.mode === 'showing');
    this.#ccBtn.setAttribute('aria-pressed', String(active));
  }

  #syncLiveUI(): void {
    const live = this.live;
    this.#liveBadge.hidden = !live;
    this.#stage.classList.toggle('is-live', live);
    this.#setCustomState('live', live);
  }

  #syncControlsVisibilityMode(): void {
    this.#stage.classList.toggle('is-no-controls', !this.controls);
  }

  #updatePipVisibility(): void {
    this.#pipBtn.hidden = !isPipSupported(this.#video);
  }

  #showControls(autoHide: boolean): void {
    this.#clearHideTimer();
    if (this.#controlsHidden) {
      this.#controlsHidden = false;
      this.#stage.classList.remove('is-controls-hidden');
    }
    if (autoHide) {
      this.#scheduleControlsHide();
    }
  }

  #scheduleControlsHide(): void {
    this.#clearHideTimer();
    if (
      this.#video.paused ||
      this.#video.ended ||
      this.#scrubbing ||
      this.#hoveringControls ||
      this.#state === 'buffering' ||
      this.#state === 'error'
    ) {
      return;
    }
    const delay = this.hideDelay;
    if (delay <= 0) return;
    this.#hideTimer = setTimeout(() => {
      if (!this.#video.paused && !this.#hoveringControls && !this.#scrubbing) {
        this.#controlsHidden = true;
        this.#stage.classList.add('is-controls-hidden');
      }
    }, delay);
  }

  #clearHideTimer(): void {
    if (this.#hideTimer !== null) {
      clearTimeout(this.#hideTimer);
      this.#hideTimer = null;
    }
  }

  #reportError(code: number, message: string): void {
    this.#errorBanner.textContent = message;
    this.#errorBanner.hidden = false;
    this.#setState('error');
    this.#showControls(false);
    this.#emit('f4:error', { code, message, src: this.src } satisfies F4ErrorDetail);
  }

  #clearError(): void {
    this.#errorBanner.textContent = '';
    this.#errorBanner.hidden = true;
  }

  #setupMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.setActionHandler('play', () => void this.play());
      ms.setActionHandler('pause', () => this.pause());
      ms.setActionHandler('seekbackward', () => this.seekBy(-10));
      ms.setActionHandler('seekforward', () => this.seekBy(10));
      ms.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') this.seek(details.seekTime);
      });
    } catch {
      // Some browsers reject specific media session action handlers
    }
  }

  #emit<K extends keyof F4PlayerEventMap>(type: K, detail: F4PlayerEventMap[K]['detail']): void {
    this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
  }
}

/**
 * Registers the `<f4-player>` custom element under `tagName` if it is not
 * already defined in the browser's `CustomElementRegistry`.
 */
export function registerF4Player(tagName = 'f4-player'): typeof F4PlayerElement {
  if (typeof customElements !== 'undefined' && !customElements.get(tagName)) {
    customElements.define(tagName, F4PlayerElement);
  }
  return F4PlayerElement;
}
