/* Self-check multiple-choice questions and term-reminder popups for lessons.
   Checks: <div data-widget="self-check"> with <li data-opt data-correct> options; each option holds a hidden
   <span class="rlw-fb"> explanation. Without JavaScript the page shows the options plus an expandable answer.
   Terms: <a class="rlw-term" data-term="x" href="#term-x"> points at a glossary <dd id="term-x"> (the single definition source). */
(() => {
  'use strict';
  if (typeof window === 'undefined') return;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  window.RLW = window.RLW || { widgets: {} };
  window.RLW.widgets = window.RLW.widgets || {};

  /* ---------- self-check ---------- */
  window.RLW.widgets['self-check'] = root => {
    const q = root.querySelector('.rlw-check-q');
    const items = [...root.querySelectorAll('li[data-opt]')];
    const hint = root.querySelector('.rlw-check-incorrect');
    root.querySelectorAll('.rlw-check-nojs').forEach(n => n.remove());
    const name = 'rlw-q-' + Math.random().toString(36).slice(2, 8);
    const fs = h('fieldset', 'rlw-check-fs');
    const lg = h('legend', 'rlw-check-legend'); lg.innerHTML = q.innerHTML;
    fs.appendChild(lg);
    const data = [];
    items.forEach((li, k) => {
      const letter = String.fromCharCode(65 + k);
      const label = h('label', 'rlw-check-opt');
      const input = document.createElement('input');
      input.type = 'radio'; input.name = name; input.value = li.dataset.opt;
      const text = h('span', 'rlw-check-text');
      text.innerHTML = li.querySelector('.rlw-opt').innerHTML;
      label.append(input, h('span', 'rlw-check-letter', letter + '.'), text);
      fs.appendChild(label);
      data.push({ input, label, fb: li.querySelector('.rlw-fb').innerHTML, correct: li.dataset.correct === 'true' });
    });
    const btn = h('button', 'rlw-ex-btn rlw-ex-primary', 'Check answer'); btn.type = 'button';
    const out = h('div', 'rlw-check-out'); out.setAttribute('role', 'status'); out.setAttribute('aria-live', 'polite');
    root.textContent = '';
    root.classList.add('rlw-check');
    root.append(fs, btn, out);
    btn.addEventListener('click', () => {
      const pick = data.find(d => d.input.checked);
      data.forEach(d => { d.label.classList.remove('is-right', 'is-wrong'); d.label.removeAttribute('data-mark'); });
      out.textContent = '';
      if (!pick) { out.appendChild(h('p', '', 'Choose an answer first, then check it.')); return; }
      pick.label.classList.add(pick.correct ? 'is-right' : 'is-wrong');
      pick.label.dataset.mark = pick.correct ? 'Correct' : 'Not quite';
      const p = h('p'); p.appendChild(h('strong', '', pick.correct ? 'Correct. ' : 'Not quite. '));
      const span = h('span'); span.innerHTML = pick.fb; p.appendChild(span);
      out.appendChild(p);
      if (!pick.correct) out.appendChild(h('p', 'rlw-check-retry', 'You can choose another answer and check again.'));
    });
  };

  /* ---------- term reminders ---------- */
  function initTerms() {
    const triggers = [...document.querySelectorAll('a.rlw-term[data-term]')];
    if (!triggers.length) return;
    let pop = null, current = null, pinned = false, hoverTimer = 0;
    const defOf = a => { const d = document.getElementById('term-' + a.dataset.term); return d ? d.textContent.trim() : ''; };
    function ensure() {
      if (pop) return pop;
      pop = h('div', 'rlw-pop'); pop.id = 'rlw-pop'; pop.setAttribute('role', 'tooltip'); pop.hidden = true;
      document.body.appendChild(pop); return pop;
    }
    function place() {
      if (!current || !pop || pop.hidden) return;
      const r = current.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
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
      current = btn; pinned = pin;
      p.textContent = '';
      p.appendChild(h('strong', '', btn.dataset.name + ': '));
      p.appendChild(document.createTextNode(btn.dataset.def));
      p.hidden = false; btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-describedby', p.id);
      place();
    }
    function close(returnFocus) {
      if (!current) return;
      const b = current; current = null; pinned = false;
      b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-describedby');
      if (pop) pop.hidden = true;
      if (returnFocus) b.focus();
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
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse' || pinned) return; clearTimeout(hoverTimer); hoverTimer = setTimeout(() => open(b, false), 150); });
      b.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; clearTimeout(hoverTimer); if (current === b && !pinned) close(false); });
      b.addEventListener('focusout', e => { if (current === b && !(e.relatedTarget && pop && pop.contains(e.relatedTarget))) close(false); });
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && current) { e.stopPropagation(); close(true); } }, true);
    document.addEventListener('pointerdown', e => { if (current && !current.contains(e.target) && !(pop && pop.contains(e.target))) close(false); });
    window.addEventListener('resize', place);
    window.addEventListener('scroll', () => { if (current && pinned) place(); }, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTerms, { once: true }); else initTerms();
})();
