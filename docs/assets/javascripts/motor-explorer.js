/* Motor Program Explorer: a guided, simplified simulation of
     Motor1.spin(direction, speed, percent); wait(seconds); Motor1.stop();
   The model is a small deterministic state machine (testable in Node); the widget below draws it.
   Simulated program time only advances inside wait(); command dwell below is animation time, not program time. */
(() => {
  'use strict';
  const DWELL = 0.35;          // seconds of animation to show a command being sent (not simulated program time)
  const DEG_PER_SEC_AT_100 = 200 * 6; // illustrative: 200 rpm at 100%
  const SPEEDS = [10, 15, 20, 25, 30, 35, 40, 45, 50];
  const DURATIONS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

  function createModel(onPhase) {
    const s = { phase: 'ready', t: 0, dwell: 0, playing: false, angle: 0, rate: 1, dir: 'forward', speed: 25, dur: 2, ran: false };
    const omega = () => (s.dir === 'forward' ? 1 : -1) * (s.speed / 100) * DEG_PER_SEC_AT_100;
    const to = p => { s.phase = p; s.dwell = 0; if (onPhase) onPhase(p, s); };
    const model = {
      state: s,
      commanded() { return s.phase === 'spin' || s.phase === 'wait'; },
      reset() { s.playing = false; s.t = 0; s.dwell = 0; s.angle = 0; s.ran = false; to('ready'); },
      setParam(key, value) { if (s.playing) return false; s[key] = value; model.reset(); return true; },
      setRate(r) { s.rate = r; },
      play() {
        if (s.phase === 'complete') model.reset();
        s.playing = true; s.ran = true;
        if (s.phase === 'ready') to('spin');
      },
      pause() { s.playing = false; },
      step() {
        if (s.playing) return false;
        s.ran = true;
        if (s.phase === 'ready') to('spin');
        else if (s.phase === 'spin') { s.t = 0; to('wait'); }
        else if (s.phase === 'wait') { s.angle += omega() * (s.dur - s.t); s.t = s.dur; to('stop'); }
        else if (s.phase === 'stop') to('complete');
        else return false;
        return true;
      },
      advance(dtReal) {
        if (!s.playing) return;
        let rem = Math.max(0, dtReal) * s.rate;
        let guard = 0;
        while (rem > 1e-9 && s.playing && guard++ < 20) {
          if (s.phase === 'ready') to('spin');
          else if (s.phase === 'spin') {
            const need = DWELL - s.dwell;
            if (rem >= need) { rem -= need; s.t = 0; to('wait'); } else { s.dwell += rem; rem = 0; }
          } else if (s.phase === 'wait') {
            const use = Math.min(rem, s.dur - s.t);
            s.t += use; s.angle += omega() * use; rem -= use;
            if (s.dur - s.t < 1e-9) { s.t = s.dur; to('stop'); }
          } else if (s.phase === 'stop') {
            const need = DWELL - s.dwell;
            if (rem >= need) { rem -= need; s.playing = false; to('complete'); } else { s.dwell += rem; rem = 0; }
          } else { s.playing = false; }
        }
      }
    };
    return model;
  }

  const api = { createModel, DWELL, DEG_PER_SEC_AT_100, SPEEDS, DURATIONS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined') return;

  /* ---------- browser widget ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const fmt = n => String(n);
  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const STATUS = {
    ready: () => 'Press Play or Step to run the instructions.',
    spin: m => `The Brain tells Motor1 to spin ${m.dir} at ${m.speed}% and continues to the next statement.`,
    wait: () => 'The Brain is waiting; Motor1 keeps spinning at the requested speed.',
    stop: () => 'The Brain sends the stop command to Motor1.',
    complete: () => 'The instructions finished. Motor1 has been told to stop.'
  };

  function wheelSvg() {
    const svg = el('svg', { viewBox: '0 0 200 200', class: 'rlw-ex-svg', role: 'img', 'aria-hidden': 'true', focusable: 'false' });
    el('rect', { x: 8, y: 8, width: 184, height: 184, rx: 20, class: 'rlw-mo-housing' }, svg);
    el('rect', { x: 8, y: 160, width: 184, height: 32, rx: 14, class: 'rlw-mo-accent' }, svg);
    el('rect', { x: 8, y: 160, width: 184, height: 14, class: 'rlw-mo-accent' }, svg);
    const wheel = el('g', { class: 'rlw-wheel' }, svg);
    el('circle', { cx: 100, cy: 100, r: 74, class: 'rlw-wh-tire' }, wheel);
    for (let k = 0; k < 12; k++) el('ellipse', { cx: 100, cy: 34, rx: 8, ry: 12, class: 'rlw-wh-roller', transform: `rotate(${k * 30} 100 100)` }, wheel);
    el('circle', { cx: 100, cy: 100, r: 50, class: 'rlw-wh-plate' }, wheel);
    for (let k = 0; k < 6; k++) el('line', { x1: 100, y1: 74, x2: 100, y2: 56, class: 'rlw-wh-spoke', transform: `rotate(${k * 60} 100 100)` }, wheel);
    el('circle', { cx: 100, cy: 100, r: 22, class: 'rlw-wh-hub' }, wheel);
    el('circle', { cx: 100, cy: 100, r: 7, class: 'rlw-wh-shaft' }, wheel);
    el('line', { x1: 100, y1: 100, x2: 100, y2: 50, class: 'rlw-wh-mark-line' }, wheel);
    el('circle', { cx: 100, cy: 46, r: 8, class: 'rlw-wh-mark' }, wheel);
    // Direction arrow (clockwise view for forward); hidden unless a spin command is active.
    const arrow = el('g', { class: 'rlw-dir-arrow' }, svg);
    el('path', { d: 'M 150 22 A 84 84 0 0 1 182 62', class: 'rlw-dir-path' }, arrow);
    el('path', { d: 'M 182 62 l -9 -2 l 4 -9 z', class: 'rlw-dir-head' }, arrow);
    return { svg, wheel, arrow };
  }

  function build(root) {
    const fallback = root.innerHTML;
    root.textContent = '';
    root.classList.add('rlw-explorer');
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const model = createModel(onPhase);
    const s = model.state;
    let raf = 0, last = 0, announced = '';

    const title = h('p', 'rlw-ex-title');
    title.appendChild(h('strong', '', 'Motor Program Explorer'));
    root.appendChild(title);
    root.appendChild(h('p', 'rlw-ex-predict', 'Predict what will change, then press Play or Step to check your prediction.'));

    const main = h('div', 'rlw-ex-main');
    // --- code panel
    const code = h('div', 'rlw-ex-code');
    code.setAttribute('role', 'group');
    code.setAttribute('aria-label', 'Program (values you can change are the three drop-down menus)');
    const lines = [h('div', 'rlw-ex-line'), h('div', 'rlw-ex-line'), h('div', 'rlw-ex-line')];
    const sp = (cls, text) => h('span', cls, text);
    const mk = (id, label, options, value) => {
      const sel = h('select', 'rlw-ex-sel');
      sel.id = `${root.dataset.rlwId}-${id}`;
      sel.setAttribute('aria-label', label);
      for (const o of options) { const op = h('option', '', fmt(o)); op.value = String(o); if (o === value) op.selected = true; sel.appendChild(op); }
      return sel;
    };
    root.dataset.rlwId = 'rlw-ex-' + Math.random().toString(36).slice(2, 7);
    const selDir = mk('dir', 'Direction argument of spin', ['forward', 'reverse'], 'forward');
    const selSpeed = mk('speed', 'Speed argument of spin, in percent', SPEEDS, 25);
    const selDur = mk('dur', 'Time argument of wait, in seconds', DURATIONS, 2);
    const L0 = lines[0]; L0.append(sp('rlw-tok-obj', 'Motor1'), '.', sp('rlw-tok-fn', 'spin'), '(', selDir, ', ', selSpeed, ', ', sp('rlw-tok-kw', 'percent'), ');');
    const L1 = lines[1]; L1.append(sp('rlw-tok-fn', 'wait'), '(', selDur, ', ', sp('rlw-tok-kw', 'seconds'), ');');
    const L2 = lines[2]; L2.append(sp('rlw-tok-obj', 'Motor1'), '.', sp('rlw-tok-fn', 'stop'), '();');
    lines.forEach(l => code.appendChild(l));
    code.appendChild(h('p', 'rlw-ex-hint', 'Change the underlined menu values, then run again. Names, punctuation and units stay fixed.'));
    main.appendChild(code);

    // --- visual panel
    const vis = h('div', 'rlw-ex-vis');
    const wsvg = wheelSvg();
    const stage = h('div', 'rlw-ex-stage'); stage.appendChild(wsvg.svg);
    const read = h('dl', 'rlw-ex-read');
    const rd = (label) => { const d = h('div'); d.appendChild(h('dt', '', label)); const v = h('dd'); d.appendChild(v); read.appendChild(d); return v; };
    const rDir = rd('Direction'), rSpeed = rd('Commanded speed'), rTime = rd('Elapsed program time');
    const stageRow = h('div', 'rlw-ex-stagerow'); stageRow.append(stage);
    const status = h('p', 'rlw-ex-status'); status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    const statusMain = h('span', 'rlw-ex-status-main'); const statusNote = h('span', 'rlw-ex-status-note');
    status.append(statusMain, statusNote);
    const controls = h('div', 'rlw-ex-controls'); controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', 'Playback controls');
    const bPlay = h('button', 'rlw-ex-btn rlw-ex-primary', 'Play'); bPlay.type = 'button';
    const bStep = h('button', 'rlw-ex-btn', 'Step'); bStep.type = 'button';
    const bReset = h('button', 'rlw-ex-btn', 'Reset'); bReset.type = 'button';
    const bSlow = h('button', 'rlw-ex-btn rlw-ex-toggle', 'Slow: off'); bSlow.type = 'button'; bSlow.setAttribute('aria-pressed', 'false');
    controls.append(bPlay, bStep, bReset, bSlow);
    vis.append(status, stageRow, controls, read);
    main.appendChild(vis);
    root.appendChild(main);

    // --- timeline
    const tlWrap = h('div', 'rlw-ex-tl');
    root.appendChild(tlWrap);
    root.appendChild(h('p', 'rlw-ex-note', 'Simplified simulation of commanded behavior; real motor acceleration and stopping may differ. Forward is drawn clockwise in this view; the real direction depends on device settings and how the motor is mounted. Program time moves only during wait().'));

    let tl = null;
    function drawTimeline() {
      const W = Math.max(240, Math.floor(tlWrap.clientWidth || 320));
      const narrow = W < 460;
      const Lp = narrow ? 8 : 70, Rp = 12;
      const D = s.dur, T = D + Math.max(0.5, D * 0.3);
      const pw = W - Lp - Rp;
      const x = t => Lp + pw * t / T;
      const x0 = x(0), x1 = x(D);
      const rowP = narrow ? 22 : 8, rowM = narrow ? rowP + 46 + 26 : rowP + 46 + 12;
      const laneH = { p: 46, m: 36 };
      const axisY = rowM + laneH.m + 14, H = axisY + 34;
      tlWrap.textContent = '';
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: 'rlw-tl-svg', role: 'img', 'aria-label': `Two-track timeline. Program track: spin command at 0 seconds, wait for ${D} seconds, stop command at ${D} seconds. Motor track: ${s.dir} at ${s.speed} percent from 0 to ${D} seconds, then stopped.` });
      const defs = el('defs', {}, svg);
      const clip = el('clipPath', { id: root.dataset.rlwId + '-clip' }, defs);
      const clipRect = el('rect', { x: x0, y: 0, width: 0, height: H }, clip);
      const lane = (y, hgt) => el('rect', { x: Lp, y, width: pw, height: hgt, class: 'rlw-tl-lane' }, svg);
      lane(rowP, laneH.p); lane(rowM, laneH.m);
      const label = (txt, y) => {
        const t = el('text', { x: narrow ? Lp : 4, y: narrow ? y - 6 : y, class: 'rlw-tl-label' }, svg);
        t.textContent = txt; return t;
      };
      label('Program', narrow ? rowP : rowP + 28); label('Motor', narrow ? rowM : rowM + 22);
      // guideline at end of wait, linking the two tracks
      el('line', { x1: x1, y1: rowP, x2: x1, y2: axisY, class: 'rlw-tl-guide' }, svg);
      // program track: wait interval (planned + elapsed)
      const by = rowP + 24, bh = 16;
      el('rect', { x: x0, y: by, width: x1 - x0, height: bh, class: 'rlw-tl-plan' }, svg);
      const progWait = el('rect', { x: x0, y: by, width: x1 - x0, height: bh, class: 'rlw-tl-done', 'clip-path': `url(#${clip.id})` }, svg);
      const wt = el('text', { x: (x0 + x1) / 2, y: by + 12, class: 'rlw-tl-text', 'text-anchor': 'middle' }, svg);
      wt.textContent = (x1 - x0) > 78 ? `wait(${fmt(D)}, seconds)` : `wait ${fmt(D)} s`;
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
      mt.textContent = (x1 - x0) > 110 ? `${arrow} ${s.dir} ${s.speed}%` : `${arrow} ${s.speed}%`;
      el('line', { x1: x1, y1: rowM + laneH.m - 4, x2: Lp + pw, y2: rowM + laneH.m - 4, class: 'rlw-tl-stopline' }, svg);
      if (Lp + pw - x1 > 50) { const st = el('text', { x: x1 + 6, y: rowM + laneH.m - 10, class: 'rlw-tl-text rlw-tl-dim' }, svg); st.textContent = 'stopped'; }
      // axis
      el('line', { x1: Lp, y1: axisY, x2: Lp + pw, y2: axisY, class: 'rlw-tl-axis' }, svg);
      const tick = (t, txt, anchor) => { el('line', { x1: x(t), y1: axisY, x2: x(t), y2: axisY + 6, class: 'rlw-tl-axis' }, svg); const tx = el('text', { x: x(t), y: axisY + 20, class: 'rlw-tl-text', 'text-anchor': anchor }, svg); tx.textContent = txt; };
      tick(0, '0 s', 'start'); tick(D, `${fmt(D)} s`, 'middle');
      const at = el('text', { x: Lp + pw, y: axisY + 32, class: 'rlw-tl-text rlw-tl-dim', 'text-anchor': 'end' }, svg); at.textContent = 'program time (simulated)';
      // cursor
      const cursor = el('g', { class: 'rlw-tl-cursor' }, svg);
      el('line', { x1: 0, y1: rowP - 2, x2: 0, y2: axisY, class: 'rlw-tl-cursor-line' }, cursor);
      el('path', { d: `M -5 ${rowP - 6} L 5 ${rowP - 6} L 0 ${rowP + 1} z`, class: 'rlw-tl-cursor-head' }, cursor);
      tlWrap.appendChild(svg);
      tl = { x, x0, x1, clipRect, cursor, dSpin, dStop, progWait };
      root.dataset.layout = narrow ? 'narrow' : 'wide';
      updateTimeline();
    }
    function updateTimeline() {
      if (!tl) return;
      const t = s.phase === 'ready' || s.phase === 'spin' ? 0 : s.t;
      const cx = tl.x(t);
      tl.clipRect.setAttribute('width', Math.max(0, cx - tl.x0));
      tl.cursor.setAttribute('transform', `translate(${cx} 0)`);
      tl.dSpin.classList.toggle('on', s.phase !== 'ready');
      tl.dStop.classList.toggle('on', s.phase === 'stop' || s.phase === 'complete');
    }

    function lineState() {
      const active = { spin: 0, wait: 1, stop: 2 }[s.phase];
      lines.forEach((l, k) => {
        const done = s.phase === 'complete' || (active != null && k < active);
        l.classList.toggle('is-active', active === k);
        l.classList.toggle('is-done', done);
      });
    }
    function statusText() {
      const main = STATUS[s.phase](s);
      let note = '';
      if (!s.playing && (s.phase === 'spin' || s.phase === 'wait' || s.phase === 'stop')) note = s.phase === 'stop' ? ' Playback is paused. Press Play or Step to finish.' : ' Playback is paused; the motor command has not changed. Press Play to continue or Step for the next statement.';
      if (statusMain.textContent !== main) statusMain.textContent = main;
      if (statusNote.textContent !== note) statusNote.textContent = note;
    }
    function render() {
      root.dataset.phase = s.phase;
      root.dataset.playing = s.playing ? 'true' : 'false';
      root.dataset.angle = String(Math.round(s.angle * 10) / 10);
      root.dataset.elapsed = s.t.toFixed(2);
      const spinning = model.commanded();
      rDir.textContent = spinning ? s.dir : 'stopped';
      rSpeed.textContent = (spinning ? s.speed : 0) + '%';
      rTime.textContent = s.t.toFixed(1) + ' s';
      wsvg.wheel.setAttribute('transform', `rotate(${(reduce && reduce.matches ? 0 : s.angle) % 360} 100 100)`);
      wsvg.arrow.setAttribute('transform', s.dir === 'reverse' ? 'translate(200 0) scale(-1 1)' : '');
      wsvg.arrow.style.display = spinning ? '' : 'none';
      stage.dataset.spinning = spinning ? 'true' : 'false';
      root.querySelector('.rlw-ex-predict').hidden = s.ran;
      bPlay.textContent = s.playing ? 'Pause' : (s.phase === 'complete' ? 'Replay' : 'Play');
      bStep.disabled = s.playing || s.phase === 'complete';
      for (const sel of [selDir, selSpeed, selDur]) sel.disabled = s.playing;
      lineState(); statusText(); updateTimeline();
    }
    function onPhase() { /* render() reads the model; kept so the model can report transitions */ }

    function frame(now) {
      raf = 0;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      model.advance(dt);
      render();
      if (s.playing) raf = requestAnimationFrame(frame);
    }
    function startLoop() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
    function stopLoop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }

    bPlay.addEventListener('click', () => {
      if (s.playing) { model.pause(); stopLoop(); } else { model.play(); startLoop(); }
      render();
    });
    bStep.addEventListener('click', () => { model.step(); render(); });
    bReset.addEventListener('click', () => { stopLoop(); model.reset(); render(); });
    bSlow.addEventListener('click', () => {
      const slow = s.rate === 1;
      model.setRate(slow ? 0.5 : 1);
      bSlow.setAttribute('aria-pressed', slow ? 'true' : 'false');
      bSlow.textContent = slow ? 'Slow: on (0.5\u00D7)' : 'Slow: off';
    });
    const edit = (key, conv) => ev => { stopLoop(); model.setParam(key, conv(ev.target.value)); if (key === 'dir' || key === 'speed' || key === 'dur') drawTimeline(); render(); };
    selDir.addEventListener('change', edit('dir', v => v));
    selSpeed.addEventListener('change', edit('speed', Number));
    selDur.addEventListener('change', edit('dur', Number));

    let rw = 0;
    const redraw = () => { const w = Math.floor(tlWrap.clientWidth); if (w && w !== rw) { rw = w; drawTimeline(); } };
    if (window.ResizeObserver) new ResizeObserver(redraw).observe(tlWrap); else window.addEventListener('resize', redraw);
    document.addEventListener('visibilitychange', () => { if (document.hidden && s.playing) { model.pause(); stopLoop(); render(); } });
    drawTimeline(); render();
    root.rlwExplorer = { model, selDir, selSpeed, selDur, bPlay, bStep, bReset, bSlow, fallback };
  }

  (window.RLW = window.RLW || { widgets: {} });
  window.RLW.widgets = window.RLW.widgets || {};
  window.RLW.widgets['motor-program-explorer'] = build;
})();
