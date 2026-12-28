/**
 * Zero-dependency HTML5 video player Web Component (`<f4-player>`) with
 * built-in themes (`modern`, `compact`, `minimal`, `classic-2011`) and an
 * extensible adapter system for HLS and FLV/MPEG-TS streams.
 *
 * Importing this entrypoint automatically registers `<f4-player>` when running
 * in a browser environment.
 *
 * @example
 * ```ts
 * import { F4PlayerElement } from "@goker/f4player";
 *
 * const player = document.querySelector("f4-player") as F4PlayerElement;
 * await player.play();
 * ```
 *
 * @module
 */

export { F4PlayerElement, registerF4Player } from './player.js';
export { nativeAdapter } from './adapters/native.js';
export { formatTime } from './utils.js';
export type {
  F4AdapterAttachOptions,
  F4ErrorDetail,
  F4MediaAdapter,
  F4PlayerEventMap,
  F4PlayerInfo,
  F4PlayerState,
  F4SkinName,
} from './types.js';

import { registerF4Player } from './player.js';

registerF4Player();
