/* Optional question sets and term reminders for lessons.
   Questions: <div data-widget="question-set"> holds one or more .rlw-q blocks. Each has .rlw-q-text, optional code, an optional
   .rlw-q-options list (each <li> carries its own hidden .rlw-fb explanation, the right one has data-correct) and a
   <details class="rlw-q-answer">. Without JavaScript every question and expandable answer is readable. With it, choices become
   radio buttons with specific feedback and several questions share one space. A wrong option shows its clue first; an optional
   .rlw-more inside .rlw-fb holds stronger help that opens on request. Nothing is scored, stored or required.
   Terms: <a class="rlw-term" data-term="x" href="#term-x"> points at a glossary <dd id="term-x"> (the single definition source). */
(() => {
  'use strict';
  if (typeof window === 'undefined') return;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  window.RLW = window.RLW || { widgets: {} };
  window.RLW.widgets = window.RLW.widgets || {};
  let count = 0;

  /* ---------- stronger help that stays closed until it is asked for ---------- */
  window.RLW.moreHelp = (...content) => { const d = h('details', 'rlw-more'), p = h('p'); p.append(...content); d.append(h('summary', '', 'More help'), p); return d; };

  /* ---------- pager shared with the coding stages: shows one panel at a time, keeps every panel's state ---------- */
  window.RLW.pager = (panels, word, onShow) => {
    let at = 0;
    const nav = h('div', 'rlw-pager'); nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', `${word} navigation`);
    const mk = text => { const b = h('button', 'rlw-btn', text); b.type = 'button'; return b; };
    const prev = mk('Previous'), next = mk('Next'), pos = h('span', 'rlw-pager-pos'); pos.setAttribute('role', 'status');
    nav.append(prev, pos, next);
    function show(k) {
      at = Math.min(panels.length - 1, Math.max(0, k));
      panels.forEach((p, i) => { p.hidden = i !== at; });
      // aria-disabled (not disabled) so keyboard focus is never dropped at either end
      prev.setAttribute('aria-disabled', String(at === 0)); next.setAttribute('aria-disabled', String(at === panels.length - 1));
      pos.textContent = `${word} ${at + 1} of ${panels.length}`;
      if (onShow) onShow(at);
    }
    prev.addEventListener('click', () => { if (at > 0) show(at - 1); });
    next.addEventListener('click', () => { if (at < panels.length - 1) show(at + 1); });
    return { nav, show };
  };

  /* ---------- named steps plus the pager, for panels with a data-name (coding stages, code views) ---------- */
  window.RLW.stepper = (root, panels, word, label, onShow) => {
    const list = h('div', 'rlw-steps'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', label);
    const steps = panels.map((p, k) => { const b = h('button', 'rlw-btn', `${k + 1}. ${p.dataset.name}`); b.type = 'button'; b.addEventListener('click', () => pager.show(k)); list.append(b); return b; });
    const pager = window.RLW.pager(panels, word, k => {
      steps.forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      if (onShow) onShow(k);
    });
    root.prepend(list); root.append(pager.nav); pager.show(0);
  };

  /* ---------- code views: the same program shown whole, focused and filled in. Without JavaScript they follow one another ---------- */
  window.RLW.widgets['code-views'] = root => {
    root.setAttribute('role', 'group'); root.setAttribute('aria-label', root.dataset.label); root.classList.add('is-ready');
    root.querySelectorAll('details.rlw-view-code').forEach(d => {
      const box = h('div', 'rlw-view-code'); d.querySelector('summary').remove(); box.append(...d.childNodes); d.replaceWith(box);
      const code = box.querySelector('pre > code'); // the scrolling element
      code.tabIndex = 0; code.setAttribute('role', 'region'); code.setAttribute('aria-label', 'Full generated project, scrollable');
    });
    window.RLW.stepper(root, [...root.querySelectorAll('.rlw-view')], 'View', 'Choose a view');
  };

  /* ---------- question sets ---------- */
  function choices(q, name) {
    const list = q.querySelector('.rlw-q-options'); if (!list) return; // think-then-compare questions keep their <details>
    const text = q.querySelector('.rlw-q-text');
    const fs = h('fieldset', 'rlw-q-choices'), legend = h('legend', 'rlw-q-text'); legend.append(...text.childNodes); fs.append(legend);
    const options = [...list.children].map((li, k) => {
      const fb = li.querySelector('.rlw-fb'); fb.remove(); fb.hidden = false;
      const label = h('label', 'rlw-q-option'), input = h('input'), body = h('span'), mark = h('span', 'rlw-q-mark');
      input.type = 'radio'; input.name = name; body.append(...li.childNodes);
      label.append(input, h('span', 'rlw-q-letter', String.fromCharCode(65 + k) + '.'), body, mark); fs.append(label);
      return { input, label, mark, fb, correct: 'correct' in li.dataset };
    });
    const check = h('button', 'rlw-btn rlw-primary', 'Check answer'); check.type = 'button';
    const out = h('div', 'rlw-feedback'); out.setAttribute('role', 'status');
    const clear = () => options.forEach(o => { o.label.removeAttribute('data-result'); o.mark.textContent = ''; });
    fs.addEventListener('change', () => { clear(); out.replaceChildren(); out.removeAttribute('data-kind'); });
    check.addEventListener('click', () => {
      clear();
      const pick = options.find(o => o.input.checked);
      if (!pick) { out.dataset.kind = 'info'; out.replaceChildren(h('p', '', 'Choose an answer first, or skip this question.')); return; }
      const kind = pick.correct ? 'success' : 'error';
      pick.label.dataset.result = out.dataset.kind = kind; pick.mark.textContent = pick.correct ? '\u2713 Correct' : '\u2717 Not quite';
      const p = h('p'), fb = pick.fb.cloneNode(true), more = fb.querySelector('.rlw-more'); if (more) more.remove();
      p.append(h('strong', '', pick.correct ? 'Correct. ' : 'Not quite. '), fb);
      if (!pick.correct) p.append(' You can try again.');
      out.replaceChildren(p, ...(more ? [window.RLW.moreHelp(...more.childNodes)] : []));
    });
    text.replaceWith(fs); list.remove(); q.querySelector('.rlw-q-answer')?.remove();
    q.append(check, out);
  }
  window.RLW.widgets['question-set'] = root => {
    const questions = [...root.querySelectorAll('.rlw-q')], id = ++count;
    root.setAttribute('role', 'group'); root.setAttribute('aria-label', root.dataset.label);
    root.classList.add('is-ready');
    questions.forEach((q, k) => choices(q, `rlw-q-${id}-${k}`));
    if (questions.length > 1) { const pager = window.RLW.pager(questions, 'Question'); root.append(pager.nav); pager.show(0); }
    root.prepend(h('p', 'rlw-qs-title', root.dataset.label));
  };

  /* ---------- term reminders ---------- */
  function initTerms() {
    const triggers = [...document.querySelectorAll('a.rlw-term[data-term]')];
    if (!triggers.length) return;
    let pop = null, current = null, pinned = false, byFocus = false, hoverTimer = 0;
    const defOf = a => { const d = document.getElementById('term-' + a.dataset.term); return d ? d.textContent.trim() : ''; };
    function ensure() {
      if (pop) return pop;
      pop = h('div', 'rlw-pop'); pop.id = 'rlw-pop'; pop.setAttribute('role', 'status'); pop.hidden = true;
      // the pointer may move onto the popup without closing it
      pop.addEventListener('pointerenter', () => clearTimeout(hoverTimer)); pop.addEventListener('pointerleave', leave);
      document.body.appendChild(pop); return pop;
    }
    function leave(e) { if (e.pointerType !== 'mouse') return; clearTimeout(hoverTimer); if (!pinned && !byFocus) hoverTimer = setTimeout(() => { if (!pinned) close(false); }, 300); }
    function place() {
      if (!current || !pop || pop.hidden) return;
      const r = current.getBoundingClientRect();
      const vw = Math.min(document.documentElement.clientWidth, document.body.clientWidth); // without the scroll bar
      pop.style.maxWidth = `min(17rem, ${vw - 16}px)`;
      const w = pop.offsetWidth, hgt = pop.offsetHeight;
      let left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), vw - w - 8);
      let top = r.bottom + 8;
      if (top + hgt > window.innerHeight - 8 && r.top - hgt - 8 > 8) top = r.top - hgt - 8;
      pop.style.left = (left + window.scrollX) + 'px';
      pop.style.top = (top + window.scrollY) + 'px';
    }
    function open(btn, pin) {
      const p = ensure();
      if (current && current !== btn) current.setAttribute('aria-expanded', 'false');
      current = btn; pinned = pin; byFocus = false;
      p.hidden = false; p.textContent = '';
      p.appendChild(h('strong', '', btn.dataset.name + ': '));
      p.appendChild(document.createTextNode(btn.dataset.def));
      btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-describedby', p.id);
      place();
    }
    function close(returnFocus) {
      if (!current) return;
      const b = current; current = null; pinned = false;
      b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-describedby');
      if (pop) pop.hidden = true;
      if (returnFocus && (pop.contains(document.activeElement))) b.focus();
    }
    triggers.forEach(a => {
      const def = defOf(a);
      if (!def) return;
      const b = h('button', 'rlw-term', a.textContent);
      b.type = 'button'; b.dataset.term = a.dataset.term; b.dataset.def = def; b.dataset.name = a.textContent;
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-label', a.textContent + ' (show meaning)');
      a.replaceWith(b);
      b.addEventListener('click', () => { if (current === b && pinned) close(false); else open(b, true); });
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || pinned) return; clearTimeout(hoverTimer); if (current !== b) hoverTimer = setTimeout(() => open(b, false), 150); });
      b.addEventListener('pointerleave', leave);
      b.addEventListener('focus', () => { if (current !== b && b.matches(':focus-visible')) { open(b, false); byFocus = true; } }); // keyboard focus shows it; Enter keeps it open
      b.addEventListener('focusout', e => { if (current === b && !(e.relatedTarget && pop && pop.contains(e.relatedTarget))) close(false); });
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) { e.stopPropagation(); close(true); } }, true);
    document.addEventListener('pointerdown', e => { if (current && !current.contains(e.target) && !(pop && pop.contains(e.target))) close(false); });
    window.addEventListener('resize', place);
    window.addEventListener('scroll', () => { if (current) place(); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTerms, { once: true }); else initTerms();
})();
