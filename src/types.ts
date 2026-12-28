/**
 * Playback lifecycle state reported by `<f4-player>`.
 */
export type F4PlayerState =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'ended'
  | 'error';

/**
 * Built-in player theme names, or a custom string skin identifier.
 */
export type F4SkinName = 'modern' | 'compact' | 'minimal' | 'classic-2011' | (string & {});

/**
 * Immutable snapshot of the player's current playback and media state.
 */
export interface F4PlayerInfo {
  /** Intrinsic video width in pixels, or `0` before metadata loads. */
  readonly width: number;
  /** Intrinsic video height in pixels, or `0` before metadata loads. */
  readonly height: number;
  /** Total media duration in seconds (`0` if unknown or live). */
  readonly duration: number;
  /** Current playback position in seconds. */
  readonly currentTime: number;
  /** Buffered ratio in the range `[0, 1]`. */
  readonly buffered: number;
  /** Playback progress ratio in the range `[0, 1]`. */
  readonly progress: number;
  /** Audio volume level in the range `[0, 1]`. */
  readonly volume: number;
  /** Whether audio output is currently muted. */
  readonly muted: boolean;
  /** Current playback speed multiplier (e.g. `1`, `1.5`, `2`). */
  readonly playbackRate: number;
  /** Whether media is actively playing. */
  readonly playing: boolean;
  /** Whether media is currently paused. */
  readonly paused: boolean;
  /** Whether playback has reached the end of the media. */
  readonly ended: boolean;
  /** Whether the player is waiting for media data. */
  readonly buffering: boolean;
  /** Whether the player is currently in fullscreen mode. */
  readonly fullscreen: boolean;
  /** Whether Picture-in-Picture mode is currently active. */
  readonly pip: boolean;
  /** Whether the active stream is treated as a live broadcast. */
  readonly live: boolean;
  /** Current high-level player state. */
  readonly state: F4PlayerState;
  /** Active media source URL. */
  readonly src: string;
  /** Name of the currently attached {@link F4MediaAdapter}. */
  readonly adapter: string;
}

/**
 * Options passed to {@link F4MediaAdapter.attach} when loading a source.
 */
export interface F4AdapterAttachOptions {
  /** Hint indicating the stream is a live broadcast. */
  live?: boolean;
}

/**
 * Pluggable media playback adapter interface for custom streaming protocols
 * such as HLS or FLV/MPEG-TS.
 */
export interface F4MediaAdapter {
  /** Unique identifier for this adapter (e.g. `"native"`, `"hls"`, `"flv"`). */
  readonly name: string;
  /** Returns `true` if this adapter can handle the given media URL. */
  canPlay(src: string, video: HTMLVideoElement): boolean;
  /** Attaches the given media source URL to the underlying `<video>` element. */
  attach(
    src: string,
    video: HTMLVideoElement,
    options?: F4AdapterAttachOptions
  ): void | Promise<void>;
  /** Cleans up active streaming resources and detaches from the `<video>` element. */
  detach(video: HTMLVideoElement): void;
}

/**
 * Payload emitted with the `f4:error` custom event.
 */
export interface F4ErrorDetail {
  /** Numeric `MediaError` code, or `0` for adapter/playback errors. */
  code: number;
  /** Human-readable error description. */
  message: string;
  /** Media source URL that triggered the error. */
  src: string;
}

/**
 * Map of custom DOM events dispatched by `<f4-player>`.
 */
export interface F4PlayerEventMap {
  /** Fired once when the player finishes initial setup. */
  'f4:ready': CustomEvent<F4PlayerInfo>;
  /** Fired when playback starts or resumes. */
  'f4:play': CustomEvent<F4PlayerInfo>;
  /** Fired when playback pauses. */
  'f4:pause': CustomEvent<F4PlayerInfo>;
  /** Fired when playback reaches the end of the media. */
  'f4:ended': CustomEvent<F4PlayerInfo>;
  /** Fired as the playback position advances. */
  'f4:timeupdate': CustomEvent<F4PlayerInfo>;
  /** Fired as additional media data is buffered. */
  'f4:progress': CustomEvent<F4PlayerInfo>;
  /** Fired when volume or muted state changes. */
  'f4:volumechange': CustomEvent<F4PlayerInfo>;
  /** Fired when playback rate changes. */
  'f4:ratechange': CustomEvent<F4PlayerInfo>;
  /** Fired when entering or exiting fullscreen mode. */
  'f4:fullscreenchange': CustomEvent<F4PlayerInfo>;
  /** Fired when entering or exiting Picture-in-Picture mode. */
  'f4:pipchange': CustomEvent<F4PlayerInfo>;
  /** Fired whenever the player transitions between {@link F4PlayerState} values. */
  'f4:statechange': CustomEvent<{ state: F4PlayerState; previous: F4PlayerState; info: F4PlayerInfo }>;
  /** Fired when a media adapter attaches to a source URL. */
  'f4:adapter': CustomEvent<{ name: string; src: string }>;
  /** Fired when media loading or playback fails. */
  'f4:error': CustomEvent<F4ErrorDetail>;
}
