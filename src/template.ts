import { ICONS } from './icons.js';

let cachedTemplate: HTMLTemplateElement | null = null;

export function getPlayerTemplate(): HTMLTemplateElement {
  if (cachedTemplate) return cachedTemplate;
  const tpl = document.createElement('template');
  tpl.innerHTML =
    `<div class="stage is-idle" part="stage">` +
    `<video part="video" playsinline></video>` +
    `<button class="big-play" part="overlay" type="button" aria-label="Play video"><span class="big-play-ring">${ICONS.play}</span></button>` +
    `<div class="spinner" part="spinner" role="status" aria-live="polite" aria-label="Buffering" hidden></div>` +
    `<div class="error-banner" part="error" role="alert" hidden></div>` +
    `<div class="controls" part="controls" role="group" aria-label="Video controls">` +
    `<button class="btn play-btn" part="play-button" type="button" aria-label="Play">${ICONS.play}</button>` +
    `<div class="deck">` +
    `<div class="seek-wrap"><span class="seek-tip" aria-hidden="true">00:00</span><input class="seek" part="seek" type="range" min="0" max="1000" step="1" value="0" aria-label="Seek timeline" aria-valuetext="00:00 of 00:00" /></div>` +
    `<div class="bar">` +
    `<div class="vol-wrap" part="volume"><button class="btn mute-btn" type="button" aria-label="Mute">${ICONS.volumeHigh}</button><input class="vol" type="range" min="0" max="100" step="1" value="100" aria-label="Volume" aria-valuetext="100%" /></div>` +
    `<span class="time" part="time">00:00 / 00:00</span>` +
    `<span class="live-badge" part="live-badge" hidden>LIVE</span>` +
    `<div class="spacer"></div>` +
    `<button class="btn rate-btn" part="rate-button" type="button" aria-label="Playback speed" title="Playback speed">1x</button>` +
    `<button class="btn cc-btn" part="captions-button" type="button" aria-label="Toggle captions" aria-pressed="false" hidden>${ICONS.captions}</button>` +
    `<button class="btn pip-btn" part="pip-button" type="button" aria-label="Picture in Picture">${ICONS.pip}</button>` +
    `<button class="btn fs-btn" part="fullscreen" type="button" aria-label="Enter fullscreen">${ICONS.fsEnter}</button>` +
    `</div></div></div><slot hidden></slot></div>`;
  cachedTemplate = tpl;
  return tpl;
}
