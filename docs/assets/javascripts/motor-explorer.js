/* Motor Program Explorer: a guided, simplified simulation of
     Motor1.spin(direction, speed, percent); wait(seconds); Motor1.stop();
   The model is a small deterministic state machine (testable in Node); the widget below draws it.
   Two things are kept apart:
   - the instructions and program time (t), which advance only while running, and t only inside wait();
   - the wheel angle, an illustration that keeps turning for as long as Motor1's last command is spin.
   play() runs to the end. step() runs one statement, then the instruction sequence rests at the boundary while the wheel
   keeps illustrating the command. pause() freezes both. */
(() => {
  'use strict';
  const DWELL = 0.35;                 // seconds shown for spin and stop during Play
  const STEP_DWELL = 0.9;             // stop stays on screen a little longer when stepping
  const DEG_PER_SEC_AT_100 = 900;     // illustrative, slow enough that the rollers do not appear to turn backward
  const SPEEDS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  const DURATIONS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

  function createModel() {
    const s = { phase: 'ready', t: 0, dwell: 0, running: false, stepping: false, frozen: false, angle: 0, rate: 1, dir: 'forward', speed: 20, dur: 2 };
    const omega = () => (s.dir === 'forward' ? 1 : -1) * (s.speed / 100) * DEG_PER_SEC_AT_100;
    const to = p => { s.phase = p; s.dwell = 0; };
    const halt = () => { s.running = false; s.stepping = false; };
    const model = {
      state: s,
      commanded() { return s.phase === 'spin' || s.phase === 'wait'; },
      between() { return !s.running && !s.frozen && model.commanded(); }, // resting between steps, command still active
      moving() { return s.running || model.between(); },
      reset() { halt(); s.frozen = false; s.t = 0; s.angle = 0; to('ready'); },
      setParam(key, value) { if (s.running) return false; s[key] = value; model.reset(); return true; },
      setRate(r) { s.rate = r; },
      play() {
        if (s.running) return false;
        if (s.phase === 'complete') model.reset();
        s.running = true; s.frozen = false;
        if (s.phase === 'ready') to('spin');
        return true;
      },
      pause() { if (!model.moving()) return false; halt(); s.frozen = true; return true; },
      step() {
        if (s.running || s.phase === 'complete') return false; // a wait or stop has to finish first
        s.frozen = false;
        if (s.phase === 'ready') { to('spin'); return true; } // spin does not wait, so this statement is already done
        if (s.phase === 'spin') to('wait');
        else if (s.phase === 'wait' && s.t >= s.dur) to('stop');
        // otherwise resume an interrupted wait or stop
        s.running = true; s.stepping = true;
        return true;
      },
      advance(dtReal) {
        let rem = Math.max(0, dtReal) * s.rate;
        const hold = s.stepping ? STEP_DWELL : DWELL;
        while (rem > 1e-9 && model.moving()) {
          let use = rem;
          if (s.running) use = Math.min(rem, Math.max(0, s.phase === 'wait' ? s.dur - s.t : hold - s.dwell));
          if (model.commanded()) s.angle += omega() * use;
          rem -= use;
          if (!s.running) continue;
          if (s.phase === 'wait') {
            s.t += use;
            if (s.dur - s.t < 1e-9) { s.t = s.dur; if (s.stepping) halt(); else to('stop'); }
          } else {
            s.dwell += use;
            if (hold - s.dwell < 1e-9) { if (s.phase === 'stop') { halt(); to('complete'); } else to('wait'); }
          }
        }
      }
    };
    return model;
  }

  const api = { createModel, DWELL, STEP_DWELL, DEG_PER_SEC_AT_100, SPEEDS, DURATIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined') return;

  /* ---------- browser widget ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  let count = 0;
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // Each status names what the Brain does and what Motor1 has been told to do.
  const STATUS = {
    ready: () => ['Ready. Press Play or Step to run the instructions.', 'Stopped.'],
    spin: s => [`Tells Motor1 to spin ${s.dir} at ${s.speed}%, then moves on.`, `Spins ${s.dir}.`],
    wait: s => [s.t < s.dur ? `Waiting for ${s.dur} ${s.dur === 1 ? 'second' : 'seconds'}.` : 'The wait is over.', 'Keeps spinning at the requested speed.'],
    stop: () => ['Sends the stop command to Motor1.', 'Told to stop.'],
    complete: () => ['Sent the stop command. The program is finished.', 'Has been told to stop.']
  };

  // Original simplified drawing: a Smart Motor behind an omni wheel seen face-on.
  function wheelSvg() {
    const X = 212, Y = 126;
    const at = (deg, extra) => ({ transform: `rotate(${deg} ${X} ${Y})`, ...extra });
    const svg = el('svg', { viewBox: '0 0 340 252', class: 'rlw-ex-svg', 'aria-hidden': 'true', focusable: 'false' });
    el('path', { d: 'M 0 214 H 24 Q 44 214 44 194 V 160', class: 'rlw-d-cable' }, svg);
    el('rect', { x: 8, y: 84, width: 190, height: 84, rx: 12, class: 'rlw-d-body' }, svg);
    el('rect', { x: 8, y: 84, width: 24, height: 84, rx: 10, class: 'rlw-d-red' }, svg);
    const label = el('text', { x: 40, y: 131, class: 'rlw-ex-motorlabel' }, svg); label.textContent = 'Motor1';
    const wheel = el('g', { class: 'rlw-wheel' }, svg);
    for (let k = 0; k < 10; k++) el('rect', at(k * 36 + 18, { x: X - 20, y: Y - 104, width: 40, height: 18, rx: 9, class: 'rlw-wh-roller-back' }), wheel);
    el('circle', { cx: X, cy: Y, r: 88, class: 'rlw-wh-rim' }, wheel);
    for (let k = 0; k < 10; k++) el('rect', at(k * 36, { x: X - 21, y: Y - 105, width: 42, height: 20, rx: 10, class: 'rlw-wh-roller' }), wheel);
    el('circle', { cx: X, cy: Y, r: 74, class: 'rlw-wh-plate' }, wheel);
    for (let k = 0; k < 6; k++) el('path', at(k * 60 + 30, { d: `M ${X - 13} ${Y - 62} Q ${X} ${Y - 68} ${X + 13} ${Y - 62} L ${X + 6} ${Y - 34} Q ${X} ${Y - 31} ${X - 6} ${Y - 34} Z`, class: 'rlw-wh-hole' }), wheel);
    el('circle', { cx: X, cy: Y, r: 21, class: 'rlw-wh-rim' }, wheel);
    el('rect', { x: X - 7, y: Y - 7, width: 14, height: 14, class: 'rlw-d-metal' }, wheel);
    el('path', { d: `M ${X} ${Y - 24} V ${Y - 72}`, class: 'rlw-wh-mark-line' }, wheel);
    el('circle', { cx: X, cy: Y - 95, r: 7, class: 'rlw-wh-mark' }, wheel);
    const arrow = el('g', { class: 'rlw-dir-arrow' }, svg);
    el('path', { d: 'M 269 27 A 114 114 0 0 1 317 80', class: 'rlw-dir-path' }, arrow);
    el('path', { d: 'M 324 96 L 307 84 L 327 75 Z', class: 'rlw-dir-head' }, arrow);
    return { svg, wheel, arrow, mirror: `translate(${2 * X} 0) scale(-1 1)`, X, Y };
  }

  function build(root) {
    root.textContent = '';
    root.classList.add('rlw-explorer');
    root.setAttribute('role', 'group'); root.setAttribute('aria-label', 'Motor Program Explorer');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const model = createModel();
    const s = model.state;
    const id = root.dataset.rlwId = 'rlw-ex-' + (++count);
    let raf = 0, last = 0;

    // --- program with three editable arguments
    const code = h('div', 'rlw-ex-code'); code.setAttribute('role', 'group'); code.setAttribute('aria-label', 'Program. Direction, speed and time can be changed.');
    const sp = (cls, text) => h('span', cls, text);
    const lines = [1, 2, 3].map(() => { const l = h('div', 'rlw-ex-line'), n = sp('rlw-ex-num'); n.setAttribute('aria-hidden', 'true'); l.append(n); return l; }); // the number itself is drawn by CSS
    const mk = (key, label, options, value) => {
      const sel = h('select', 'rlw-ex-sel'); sel.id = `${id}-${key}`; sel.setAttribute('aria-label', label);
      for (const o of options) { const op = h('option', '', String(o)); op.value = String(o); op.selected = o === value; sel.append(op); }
      sel.addEventListener('change', () => { if (model.setParam(key, key === 'dir' ? sel.value : Number(sel.value))) { stopLoop(); drawTimeline(); render(); } });
      return sel;
    };
    const selects = [mk('dir', 'Direction', ['forward', 'reverse'], s.dir), mk('speed', 'Speed in percent', SPEEDS, s.speed), mk('dur', 'Wait time in seconds', DURATIONS, s.dur)];
    const arg = (sel, after) => { const g = h('span', 'rlw-ex-arg'); g.append(sel, after); return g; };
    lines[0].append(sp('rlw-tok-name', 'Motor1'), '.', sp('rlw-tok-fn', 'spin'), '(', arg(selects[0], ','), ' ', arg(selects[1], ','), ' percent);');
    lines[1].append(sp('rlw-tok-fn', 'wait'), '(', arg(selects[2], ','), ' seconds);');
    lines[2].append(sp('rlw-tok-name', 'Motor1'), '.', sp('rlw-tok-fn', 'stop'), '();');
    code.append(...lines);

    // --- stage, controls, status, live values
    const w = wheelSvg(); const stage = h('div', 'rlw-ex-stage'); stage.append(w.svg);
    const controls = h('div', 'rlw-controls'); controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', 'Playback');
    const btn = (text, cls) => { const b = h('button', 'rlw-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; controls.append(b); return b; };
    // all three labels share one grid cell, so the button is always as wide as the longest and its neighbours never move
    const bPlay = btn('', 'rlw-primary rlw-ex-play');
    const playLabels = ['Play', 'Pause', 'Replay'].map(t => { const x = h('span', '', t); bPlay.append(x); return x; });
    const bStep = btn('Step'), bReset = btn('Reset'), bSlow = btn('Slow');
    bSlow.setAttribute('aria-pressed', 'false');
    const status = h('div', 'rlw-ex-status'); status.setAttribute('role', 'status');
    const row = name => { const p = h('p'); p.append(h('strong', '', name + ' ')); const v = h('span'); p.append(v); status.append(p); return v; };
    const stBrain = row('Brain:'), stMotor = row('Motor1:'); const stPause = h('p', 'rlw-ex-paused'); status.append(stPause);
    const read = h('dl', 'rlw-ex-read');
    const rd = label => { const d = h('div'), v = h('dd'); d.append(h('dt', '', label), v); read.append(d); return v; };
    const rDir = rd('Direction'), rSpeed = rd('Requested speed'), rTime = rd('Program time');
    const main = h('div', 'rlw-ex-main'); main.append(stage, controls, status, read);
    const tlWrap = h('div', 'rlw-ex-tl');
    root.append(code, main, tlWrap, h('p', 'rlw-ex-note', 'Simplified simulation of requested motion. Real motors take time to speed up and slow down. The menu offers ten speeds; your programs can use other values from 0 to 100. Forward is drawn clockwise here; the real direction depends on your motor settings and mounting.'));

    let tl = null;
    function drawTimeline() {
      const W = Math.max(220, Math.floor(tlWrap.clientWidth || 320));
      const narrow = W < 460;
      const Lp = narrow ? 8 : 78, Rp = 12;
      const D = s.dur, T = D + Math.max(0.5, D * 0.3);
      const pw = W - Lp - Rp;
      const x = t => Lp + pw * t / T;
      const x0 = x(0), x1 = x(D);
      const rowP = narrow ? 24 : 9, rowM = rowP + 50 + (narrow ? 28 : 12);
      const laneH = { p: 50, m: 38 };
      const axisY = rowM + laneH.m + 12, H = axisY + 26;
      tlWrap.textContent = '';
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'rlw-tl-svg', role: 'img', 'aria-label': `Two-track timeline. Brain track: spin command at 0 seconds, wait for ${D} seconds, stop command at ${D} seconds. Motor1 track: ${s.dir} at ${s.speed} percent from 0 to ${D} seconds, then stopped.` });
      const defs = el('defs', {}, svg);
      const clip = el('clipPath', { id: root.dataset.rlwId + '-clip' }, defs);
      const clipRect = el('rect', { x: x0, y: 0, width: 0, height: H }, clip);
      const lane = (y, hgt) => el('rect', { x: Lp, y, width: pw, height: hgt, class: 'rlw-tl-lane' }, svg);
      lane(rowP, laneH.p); lane(rowM, laneH.m);
      const label = (txt, y) => {
        const t = el('text', { x: narrow ? Lp + 8 : 4, y: narrow ? y - 6 : y, class: 'rlw-tl-label' }, svg);
        t.textContent = txt; return t;
      };
      label('Brain', narrow ? rowP : rowP + 30); label('Motor1', narrow ? rowM : rowM + 22);
      // guideline at end of wait, linking the two tracks
      el('line', { x1: x1, y1: rowP, x2: x1, y2: axisY, class: 'rlw-tl-guide' }, svg);
      // program track: wait interval (planned + elapsed)
      const by = rowP + 25, bh = 20;
      el('rect', { x: x0, y: by, width: x1 - x0, height: bh, class: 'rlw-tl-plan' }, svg);
      el('rect', { x: x0, y: by, width: x1 - x0, height: bh, class: 'rlw-tl-done', 'clip-path': `url(#${clip.id})` }, svg);
      const wt = el('text', { x: (x0 + x1) / 2, y: by + 14.5, class: 'rlw-tl-text', 'text-anchor': 'middle' }, svg);
      wt.textContent = (x1 - x0) > 110 ? `wait(${D}, seconds)` : 'wait';
      const diamond = (cx, cy) => el('path', { d: `M ${cx} ${cy - 6} l 6 6 l -6 6 l -6 -6 z`, class: 'rlw-tl-ev' }, svg);
      const dSpin = diamond(x0, rowP + 11), dStop = diamond(x1, rowP + 11);
      const t1 = el('text', { x: x0 + 9, y: rowP + 15, class: 'rlw-tl-text' }, svg); t1.textContent = 'spin';
      const t2 = el('text', { x: x1 + 9, y: rowP + 15, class: 'rlw-tl-text' }, svg); t2.textContent = 'stop';
      // motor track: commanded movement during wait, stopped after
      const my = rowM + 5, mh = laneH.m - 10;
      el('rect', { x: x0, y: my, width: x1 - x0, height: mh, class: 'rlw-tl-plan rlw-tl-motor' }, svg);
      el('rect', { x: x0, y: my, width: x1 - x0, height: mh, class: 'rlw-tl-done rlw-tl-motor', 'clip-path': `url(#${clip.id})` }, svg);
      const mt = el('text', { x: (x0 + x1) / 2, y: my + mh / 2 + 4.5, class: 'rlw-tl-text', 'text-anchor': 'middle' }, svg);
      const arrow = s.dir === 'forward' ? '\u25B6' : '\u25C0';
      mt.textContent = (x1 - x0) > 120 ? `${arrow} ${s.dir} ${s.speed}%` : `${arrow} ${s.speed}%`;
      el('line', { x1: x1, y1: rowM + laneH.m - 4, x2: Lp + pw, y2: rowM + laneH.m - 4, class: 'rlw-tl-stopline' }, svg);
      if (Lp + pw - x1 > 58) { const st = el('text', { x: x1 + 6, y: rowM + laneH.m - 10, class: 'rlw-tl-text rlw-tl-dim' }, svg); st.textContent = 'stopped'; }
      // axis
      el('line', { x1: Lp, y1: axisY, x2: Lp + pw, y2: axisY, class: 'rlw-tl-axis' }, svg);
      const tick = (t, txt, anchor) => { el('line', { x1: x(t), y1: axisY, x2: x(t), y2: axisY + 6, class: 'rlw-tl-axis' }, svg); const tx = el('text', { x: x(t), y: axisY + 20, class: 'rlw-tl-text', 'text-anchor': anchor }, svg); tx.textContent = txt; };
      tick(0, '0 s', 'start'); tick(D, `${D} s`, 'middle');
      // cursor
      const cursor = el('g', { class: 'rlw-tl-cursor' }, svg);
      el('line', { x1: 0, y1: rowP - 2, x2: 0, y2: axisY, class: 'rlw-tl-cursor-line' }, cursor);
      el('path', { d: `M -5 ${rowP - 6} L 5 ${rowP - 6} L 0 ${rowP + 1} z`, class: 'rlw-tl-cursor-head' }, cursor);
      tlWrap.appendChild(svg);
      tl = { x, x0, clipRect, cursor, dSpin, dStop };
      root.dataset.layout = narrow ? 'narrow' : 'wide';
      updateTimeline();
    }
    function updateTimeline() {
      if (!tl) return;
      const cx = tl.x(shownTime());
      tl.clipRect.setAttribute('width', Math.max(0, cx - tl.x0));
      tl.cursor.setAttribute('transform', `translate(${cx} 0)`);
      tl.dSpin.classList.toggle('on', s.phase !== 'ready');
      tl.dStop.classList.toggle('on', s.phase === 'stop' || s.phase === 'complete');
    }

    // Reduced motion: no wheel rotation, and time advances in half-second jumps instead of gliding.
    const still = () => Boolean(reduce && reduce.matches);
    const shownTime = () => still() && s.t < s.dur ? Math.floor(s.t * 2) / 2 : s.t;
    const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; }; // keeps the live region quiet between phases

    function render() {
      const on = model.commanded();
      root.dataset.phase = s.phase; root.dataset.running = String(s.running); root.dataset.moving = String(model.moving() && on);
      root.dataset.angle = s.angle.toFixed(1); root.dataset.elapsed = s.t.toFixed(2);
      setText(rDir, on ? s.dir : 'stopped'); setText(rSpeed, (on ? s.speed : 0) + '%'); setText(rTime, shownTime().toFixed(1) + ' s');
      w.wheel.setAttribute('transform', `rotate(${still() ? 0 : s.angle % 360} ${w.X} ${w.Y})`);
      w.arrow.setAttribute('transform', s.dir === 'reverse' ? w.mirror : ''); w.arrow.style.display = on ? '' : 'none';
      const active = { spin: 0, wait: 1, stop: 2, complete: 2 }[s.phase];
      lines.forEach((l, k) => {
        l.classList.toggle('is-active', active === k);
        l.classList.toggle('is-done', s.phase === 'complete' || k < active);
        if (active === k) l.setAttribute('aria-current', 'step'); else l.removeAttribute('aria-current');
      });
      const [brain, motor] = STATUS[s.phase](s); setText(stBrain, brain); setText(stMotor, motor);
      setText(stPause, model.between() ? 'Program paused between steps; Motor1 is still following the spin command.' + (still() ? '' : ' The animation shows the command, not extra program time.')
        : !s.frozen ? '' : on ? 'Simulation paused. Motor1\u2019s last command is still active.' : 'Simulation paused.');
      const word = model.moving() ? 'Pause' : s.phase === 'complete' ? 'Replay' : 'Play';
      for (const x of playLabels) x.classList.toggle('is-off', x.textContent !== word);
      bStep.setAttribute('aria-disabled', String(s.running || s.phase === 'complete')); // stays focusable while a step runs
      for (const sel of selects) sel.disabled = s.running;
      updateTimeline();
    }

    function frame(now) {
      raf = 0;
      if (!root.isConnected) return;
      model.advance(Math.min(0.1, (now - last) / 1000)); last = now;
      render();
      startLoop(now);
    }
    // Runs while something moves. With reduced motion nothing moves between steps, so nothing is scheduled.
    function startLoop(now) { if (!raf && (s.running || model.between() && !still())) { last = now ?? performance.now(); raf = requestAnimationFrame(frame); } }
    function stopLoop() { cancelAnimationFrame(raf); raf = 0; }

    bPlay.addEventListener('click', () => { if (model.pause()) stopLoop(); else { model.play(); startLoop(); } render(); });
    bStep.addEventListener('click', () => { if (model.step()) { startLoop(); render(); } });
    bReset.addEventListener('click', () => { stopLoop(); model.reset(); render(); });
    bSlow.addEventListener('click', () => { const slow = s.rate === 1; model.setRate(slow ? 0.5 : 1); bSlow.setAttribute('aria-pressed', String(slow)); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && model.pause()) { stopLoop(); render(); } });
    if (reduce && reduce.addEventListener) reduce.addEventListener('change', () => { startLoop(); render(); });

    let rw = 0;
    const redraw = () => { const width = Math.floor(tlWrap.clientWidth); if (width && width !== rw) { rw = width; drawTimeline(); } };
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(tlWrap); else window.addEventListener('resize', redraw);
    drawTimeline(); render();
  }

  (window.RLW = window.RLW || { widgets: {} });
  window.RLW.motorArt = { drawWheel: wheelSvg, DEG_PER_SEC_AT_100 }; // shared with program-player.js
  window.RLW.widgets = window.RLW.widgets || {};
  window.RLW.widgets['motor-program-explorer'] = build;
})();
