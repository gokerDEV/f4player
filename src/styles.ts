import playerCss from './player.css' with { type: 'text' };

let sharedSheet: CSSStyleSheet | null = null;

export function applyPlayerStyles(shadowRoot: ShadowRoot): void {
  if (
    typeof CSSStyleSheet !== 'undefined' &&
    'replaceSync' in CSSStyleSheet.prototype &&
    'adoptedStyleSheets' in shadowRoot
  ) {
    if (!sharedSheet) {
      sharedSheet = new CSSStyleSheet();
      sharedSheet.replaceSync(playerCss);
    }
    shadowRoot.adoptedStyleSheets = [sharedSheet];
    return;
  }

  const style = document.createElement('style');
  style.textContent = playerCss;
  shadowRoot.prepend(style);
}
