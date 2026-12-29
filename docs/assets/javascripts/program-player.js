/* "Run my code" for the optional challenge: plays back what the student's current program asks Motor1 to do.
   It never runs C++. It reads the statements that lesson-checker.js recognized and shows requested motion over program time.
   createRun() is a pure model (testable in Node): position and angle depend only on the program time t. */
(() => {
  'use strict';
  const MAX_SECONDS = 60, MAX_STATEMENTS = 200;
  const num = x => String(Math.round(x * 100) / 100);
  const sec = x => `${num(x)} s`;
  const spins = s => `spin ${s.dir === 'reverse' ? 'in reverse' : s.dir} at ${num(s.speed)}%`;

  function createRun(checker, stmts, degPerSecAt100) {
    const { segs, total } = checker.timeline(stmts);
    const waits = [];
    for (const s of segs) { let t = s.start; for (const w of s.waits) { waits.push({ from: t, to: t += w.seconds, line: w.line, seg: s }); } }
    const last = segs[segs.length - 1];
    return {
      total, last, segs,
      // The state at program time t. At the end it is the last command, which stays in effect when playback stops.
      at(t) { const w = t < total ? waits.find(x => t < x.to) : null; return w ? { seg: w.seg, line: w.line, done: false } : { seg: last, line: last.line, done: true }; },
      angle(t) { return segs.reduce((sum, s) => sum + (s.type === 'spin' ? (s.dir === 'forward' ? 1 : -1) * s.speed / 100 * degPerSecAt100 * Math.min(s.dur, Math.max(0, t - s.start)) : 0), 0); },
      describe() { // the same information as the animation, in words
        const rows = segs.filter(s => s !== last || s.dur).map(s => {
          const what = s.line === null ? 'no command yet, so Motor1 is stopped' : s.type === 'stop' ? 'stopped' : spins(s);
          return s.dur ? `${sec(s.start)} to ${sec(s.start + s.dur)}: ${what}.` : `At ${sec(s.start)}: told to ${s.type === 'stop' ? 'stop' : spins(s)}, then given a new command right away.`;
        });
        rows.push(`At ${sec(total)} the program ends. ` + (last.line === null ? 'Motor1 never received a command.' : last.type === 'stop' ? 'Motor1 has been told to stop.' : `The last command is still ${spins(last)}. Motor1 has not been told to stop.`));
        return rows;
      }
    };
  }
  function limit(stmts, total) {
    if (stmts.length > MAX_STATEMENTS) return `This tool can play up to ${MAX_STATEMENTS} commands. Your program has ${stmts.length}.`;
    if (total > MAX_SECONDS) return `This tool can play up to ${MAX_SECONDS} seconds. Your program waits for ${num(total)} seconds in total.`;
    return '';
  }

  const api = { createRun, limit, MAX_SECONDS, MAX_STATEMENTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window === 'undefined') return;

  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  /* read() returns { stmts } or { problem: [heading, text, ...] }. onLine(line or 0) marks the statement being shown. */
  function build({ read, onLine }) {
    const { drawWheel, DEG_PER_SEC_AT_100 } = window.RLW.motorArt;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const el = h('div', 'rlw-run'); el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Run my code');
    const row = h('div', 'rlw-controls');
    const btn = (text, cls) => { const b = h('button', 'rlw-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; row.append(b); return b; };
    const bRun = btn('Run my code'), bStop = btn('Stop playback');
    const status = h('div', 'rlw-feedback'); status.setAttribute('role', 'status');
    const view = h('div', 'rlw-run-view'); view.hidden = true;
    const w = drawWheel(), stage = h('div', 'rlw-ex-stage'); stage.append(w.svg);
    const list = h('dl', 'rlw-ex-read');
    const read1 = label => { const d = h('div'), v = h('dd'); d.append(h('dt', '', label), v); list.append(d); return v; };
    const rDir = read1('Direction'), rSpeed = read1('Requested speed'), rTime = read1('Program time');
    const words = h('div', 'rlw-run-words'), steps = h('ol'); words.append(h('p', '', 'What your program asks for:'), steps);
    view.append(stage, list, words);
    el.append(row, status, view, h('p', 'rlw-ex-note', 'Simplified simulation of the commands in your program, right or wrong. It does not compile your code or check the goal, and a real motor takes time to speed up and slow down.'));

    let run = null, t = 0, last = 0, raf = 0;
    const say = (kind, ...lines) => {
      const key = lines.join('\n'); if (status.dataset.key === key) return; // the live region speaks only when something changed
      status.dataset.key = key; status.dataset.kind = kind; status.replaceChildren(...lines.map((l, k) => { const p = h('p'); p.append(k ? l : h('strong', '', l)); return p; }));
    };
    function halt() { cancelAnimationFrame(raf); raf = 0; bStop.setAttribute('aria-disabled', 'true'); el.dataset.running = 'false'; onLine(0); }
    function clear() { halt(); run = null; t = 0; view.hidden = true; status.replaceChildren(); delete status.dataset.key; status.removeAttribute('data-kind'); }

    function render() {
      const now = run.at(t), s = now.seg, on = s.type === 'spin', still = reduce.matches;
      const shown = still && !now.done ? Math.floor(t * 2) / 2 : t;
      rDir.textContent = on ? s.dir : 'stopped'; rSpeed.textContent = (on ? num(s.speed) : 0) + '%'; rTime.textContent = shown.toFixed(1) + ' s';
      const angle = run.angle(t); el.dataset.angle = angle.toFixed(1); el.dataset.elapsed = t.toFixed(2);
      w.wheel.setAttribute('transform', `rotate(${still ? 0 : angle % 360} ${w.X} ${w.Y})`);
      w.arrow.setAttribute('transform', s.dir === 'reverse' ? w.mirror : ''); w.arrow.style.display = on && s.speed ? '' : 'none';
      if (!now.done) { onLine(now.line); say('info', `Running line ${now.line}: wait`, s.line === null ? 'Motor1 has not received a command yet.' : on ? `Motor1 keeps following line ${s.line}: ${spins(s)}.` : `Motor1 stays stopped because of line ${s.line}.`); return; }
      halt();
      say('info', 'Playback finished.', s.line === null ? 'Motor1 never received a command.' : on ? `The animation ends here, but Motor1\u2019s last command is still ${spins(s)} (line ${s.line}). Nothing has told it to stop.` : `Motor1\u2019s last command was stop (line ${s.line}).`,
        ...(run.total ? [] : ['Your program has no waits, so the Brain sends every command right away.']));
    }
    function frame(now) {
      raf = 0; if (!el.isConnected || !run) return;
      t = Math.min(run.total, t + Math.min(0.1, (now - last) / 1000)); last = now; // a hidden tab simply holds its place
      render(); if (!run.at(t).done) raf = requestAnimationFrame(frame);
    }
    bRun.addEventListener('click', () => {
      clear();
      const r = read(); if (r.problem) return say('info', 'Nothing was played.', ...r.problem);
      const next = createRun(window.RLW.checker, r.stmts, DEG_PER_SEC_AT_100), tooLong = limit(r.stmts, next.total);
      if (tooLong) return say('info', 'Nothing was played.', tooLong);
      run = next; steps.replaceChildren(...run.describe().map(x => h('li', '', x))); view.hidden = false;
      el.dataset.running = 'true'; bStop.setAttribute('aria-disabled', 'false'); last = performance.now(); render();
      if (!run.at(t).done) raf = requestAnimationFrame(frame);
    });
    bStop.addEventListener('click', () => { if (!raf) return; halt(); say('info', `You stopped the playback at ${t.toFixed(1)} s.`, 'The program had not finished.'); });
    halt();
    return { el, clear, stale() { if (!run && !status.childNodes.length) return; clear(); say('info', 'Your code changed.', 'Run it again to see the new motion.'); } };
  }
  window.RLW = window.RLW || { widgets: {} };
  window.RLW.programPlayer = build;
})();
