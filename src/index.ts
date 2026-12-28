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

declare global {
  interface HTMLElementTagNameMap {
    'f4-player': import('./player.js').F4PlayerElement;
  }
}
