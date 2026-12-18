/* Make the theme's existing "Close search" control visible and obvious.
   Zensical 0.1.7 renders search in an open shadow root and draws that control as a magnifier icon, so it is easy to miss
   (especially on phones, where search fills the viewport). We only inject CSS into the shadow root (no DOM changes), so the
   theme keeps handling closing, Escape, focus return and results. Selectors use the stable aria-label, not minified class names. */
(() => {
  'use strict';
  const CLOSE = 'button[aria-label="Close search"]';
  const CSS = `
    ${CLOSE} { order:3; width:auto; min-width:44px; height:44px; margin-block:-4px; padding:0 .55rem; gap:.25rem; color:rgb(var(--color-foreground)); font-size:14px; font-weight:600; }
    ${CLOSE} svg { display:none; }
    ${CLOSE}::after { content:"\\00d7" " Close"; position:relative; z-index:1; white-space:nowrap; line-height:1; }
  `;
  const seen = new WeakSet();
  function adopt(root) {
    if (seen.has(root)) return; seen.add(root);
    try { const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet]; }
    catch (e) { const style = document.createElement('style'); style.textContent = CSS; root.append(style); }
  }
  function scan() { for (const el of document.body.children) if (el.shadowRoot) adopt(el.shadowRoot); }
  function init() {
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true });
    document.addEventListener('click', scan, true); document.addEventListener('keydown', scan, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
