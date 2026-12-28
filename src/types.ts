export type F4PlayerState =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'ended'
  | 'error';

export type F4SkinName = 'modern' | 'compact' | 'minimal' | 'classic-2011' | (string & {});

export interface F4PlayerInfo {
  readonly width: number;
  readonly height: number;
  readonly duration: number;
  readonly currentTime: number;
  readonly buffered: number;
  readonly progress: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly playbackRate: number;
  readonly playing: boolean;
  readonly paused: boolean;
  readonly ended: boolean;
  readonly buffering: boolean;
  readonly fullscreen: boolean;
  readonly pip: boolean;
  readonly live: boolean;
  readonly state: F4PlayerState;
  readonly src: string;
  readonly adapter: string;
}

export interface F4AdapterAttachOptions {
  live?: boolean;
}

export interface F4MediaAdapter {
  readonly name: string;
  canPlay(src: string, video: HTMLVideoElement): boolean;
  attach(
    src: string,
    video: HTMLVideoElement,
    options?: F4AdapterAttachOptions
  ): void | Promise<void>;
  detach(video: HTMLVideoElement): void;
}

export interface F4ErrorDetail {
  code: number;
  message: string;
  src: string;
}

export interface F4PlayerEventMap {
  'f4:ready': CustomEvent<F4PlayerInfo>;
  'f4:play': CustomEvent<F4PlayerInfo>;
  'f4:pause': CustomEvent<F4PlayerInfo>;
  'f4:ended': CustomEvent<F4PlayerInfo>;
  'f4:timeupdate': CustomEvent<F4PlayerInfo>;
  'f4:progress': CustomEvent<F4PlayerInfo>;
  'f4:volumechange': CustomEvent<F4PlayerInfo>;
  'f4:ratechange': CustomEvent<F4PlayerInfo>;
  'f4:fullscreenchange': CustomEvent<F4PlayerInfo>;
  'f4:pipchange': CustomEvent<F4PlayerInfo>;
  'f4:statechange': CustomEvent<{ state: F4PlayerState; previous: F4PlayerState; info: F4PlayerInfo }>;
  'f4:adapter': CustomEvent<{ name: string; src: string }>;
  'f4:error': CustomEvent<F4ErrorDetail>;
}
