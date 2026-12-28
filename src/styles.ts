import { PLAYER_CSS } from './styles.generated.js';

let sharedSheet: CSSStyleSheet | null = null;

export function applyPlayerStyles(shadowRoot: ShadowRoot): void {
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype &&
    'adoptedStyleSheets' in shadowRoot
  ) {
    if (!sharedSheet) {
      sharedSheet = new CSSStyleSheet();
      sharedSheet.replaceSync(PLAYER_CSS);
    }
    shadowRoot.adoptedStyleSheets = [sharedSheet];
    return;
  }

  const style = document.createElement('style');
  style.textContent = PLAYER_CSS;
  shadowRoot.prepend(style);
}
