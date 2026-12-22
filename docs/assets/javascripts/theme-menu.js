/* Replaces the theme's cycling palette button with a labelled menu of every configured palette.
   Selecting an option clicks the theme's own (hidden) radio input, so the theme keeps applying and saving the choice.
   Options come from zensical.toml: removing a palette there is enough to retire it. */
(() => {
  'use strict';
  function init() {
    const form = document.querySelector('form[data-md-component="palette"]');
    const inputs = form ? [...form.querySelectorAll('input[name="__palette"]')] : [];
    if (inputs.length < 2) return;
    const root = document.createElement('div'); root.className = 'md-header__option rlw-theme';
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'md-header__button md-icon rlw-theme-button';
    button.setAttribute('aria-haspopup', 'true'); button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', 'rlw-theme-menu');
    const menu = document.createElement('div');
    menu.id = 'rlw-theme-menu'; menu.className = 'rlw-theme-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Appearance'); menu.hidden = true;
    const icons = inputs.map((input, i) => form.querySelector(`label[for="__palette_${(i + 1) % inputs.length}"] svg`));
    const items = inputs.map(input => {
      const item = document.createElement('button');
      item.type = 'button'; item.tabIndex = -1; item.setAttribute('role', 'menuitemradio');
      item.textContent = input.getAttribute('aria-label');
      item.addEventListener('click', () => { input.click(); update(); close(true); });
      menu.append(item); return item;
    });
    const attr = (e, k) => e.getAttribute('data-md-color-' + k);
    const current = () => Math.max(0, inputs.findIndex(i => ['scheme', 'accent'].every(k => attr(i, k) === attr(document.body, k))));
    function update() {
      const k = current();
      items.forEach((item, i) => item.setAttribute('aria-checked', String(i === k)));
      const label = 'Appearance: ' + items[k].textContent;
      button.setAttribute('aria-label', label); button.title = label;
      if (icons[k]) button.replaceChildren(icons[k].cloneNode(true));
    }
    function open() { update(); menu.hidden = false; button.setAttribute('aria-expanded', 'true'); items[current()].focus(); }
    function close(focus) { if (menu.hidden) return; menu.hidden = true; button.setAttribute('aria-expanded', 'false'); if (focus) button.focus(); }
    button.addEventListener('click', () => menu.hidden ? open() : close(true));
    button.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); open(); } });
    menu.addEventListener('keydown', e => {
      const at = items.indexOf(document.activeElement), n = items.length;
      const next = { ArrowDown: at + 1, ArrowUp: at - 1 + n, Home: 0, End: n - 1 }[e.key];
      if (next !== undefined) { e.preventDefault(); items[next % n].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') close(false);
    });
    document.addEventListener('pointerdown', e => { if (!root.contains(e.target)) close(false); });
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['data-md-color-scheme', 'data-md-color-accent'] });
    root.append(button, menu); form.after(root); form.hidden = true; update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
