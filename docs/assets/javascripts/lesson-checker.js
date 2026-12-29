/* Practice checker for the P1 lesson. Pure functions only: student text is tokenized and compared as data.
   It is never evaluated, compiled, sent anywhere or inserted as HTML. It reads only these commands:
     Motor1.spin(forward|reverse, number, percent);   wait(number, seconds);   Motor1.stop();
   (and the VEX short names fwd, rev, pct and sec).

   parse()    -> { errors, stmts }. Each error has the source line of the token it is about and a class (cls):
                   syntax       breaks a C++ rule, so it cannot compile
                   name         a name that does not exist in the practice project, so it cannot compile
                   args         arguments that do not fit the command
                   unsupported  a form this tool cannot check. It may be valid C++, and the message never says that it is wrong
   timeline() -> what Motor1 is asked to do over program time. Used for comparing and for playback.
   compare()  -> null when the requested motion matches the goal, otherwise the first difference. */
(() => {
  'use strict';
  const NUM = /^(\d+\.?\d*|\.\d+)$/;
  const OTHER_NUM = /^(0[xX][\da-fA-F]+|0[bB][01]+|(\d[\d']*\.?[\d']*|\.\d+)([eE][+-]?\d+)?)[uUlLfF]*$/; // valid C++ numbers this tool does not read
  const CLS = { semicolon: 'syntax', paren: 'syntax', punct: 'syntax', comma: 'syntax', number: 'syntax', comment: 'syntax', case: 'name', name: 'name', order: 'args', args: 'args', unsupported: 'unsupported' };
  const DIRS = { forward: 'forward', fwd: 'forward', reverse: 'reverse', rev: 'reverse' };
  const PERCENT = ['percent', 'pct'], SECONDS = ['seconds', 'sec'];
  const SPEED_UNITS = ['rpm', 'dps', 'volt', 'velocityUnits', 'voltageUnits'];
  const STOP_MODES = ['coast', 'brake', 'hold'];

  function tokenize(src) {
    src = src.replace(/\r\n?/g, '\n');
    const toks = [];
    const n = src.length;
    let i = 0, line = 1;
    const word = (t, re) => { let j = i + 1; while (j < n && re.test(src[j])) j++; toks.push({ t, v: src.slice(i, j), line }); i = j; };
    while (i < n) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const e = src.indexOf('*/', i + 2);
        if (e < 0) { toks.push({ t: 'open-comment', v: '/*', line }); break; }
        for (; i < e + 2; i++) if (src[i] === '\n') line++;
        continue;
      }
      if (c === '"') { // text stays one token, so punctuation inside it is not read as code
        let j = i + 1;
        while (j < n && src[j] !== '"' && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
        toks.push({ t: 'other', v: '"', line }); i = Math.min(n, src[j] === '"' ? j + 1 : j); continue;
      }
      if (/[A-Za-z_]/.test(c)) { word('id', /[A-Za-z0-9_]/); continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) { word('num', /[A-Za-z0-9_.]/); continue; }
      toks.push({ t: '.,;()'.includes(c) ? c : 'other', v: c, line }); i++;
    }
    return toks;
  }

  function parse(src) {
    const toks = tokenize(String(src));
    const errors = [], stmts = [];
    const n = toks.length;
    let i = 0;
    const err = (kind, line, msg, more) => { if (!errors.some(e => e.line === line && e.kind === kind)) errors.push({ kind, cls: CLS[kind], line, msg: `Line ${line}: ${msg}`, more }); };
    const at = t => i < n && toks[i].t === t;
    const recover = line => { while (i < n && toks[i].t !== ';' && toks[i].line === line) i++; if (at(';')) i++; };
    const isWord = t => t && (t.t === 'id' || t.t === 'num');
    const only = (group, t) => group.length === 1 && group[0].t === t;

    // Reads argument groups after '(' up to its ')'. ok is false when the punctuation itself is broken.
    function args(open) {
      const groups = [[]], commas = [];
      let depth = 0, closed = false, last = open;
      while (i < n && toks[i].t !== ';') {
        const t = toks[i];
        // a new command on a later line means that this one was never closed
        if (t.t === 'id' && t.line > last.line && /^(motor1|wait)$/i.test(t.v) && toks[i + 1] && '.('.includes(toks[i + 1].t)) break;
        i++; last = t;
        if (t.t === ')' && depth === 0) { closed = true; break; }
        if (t.t === '(') depth++; else if (t.t === ')') depth--;
        if (t.t === ',' && depth === 0) { commas.push(t); groups.push([]); } else groups[groups.length - 1].push(t);
      }
      if (!closed) { err('paren', last.line, 'a closing parenthesis ) seems to be missing.'); return { ok: false, closed, end: last.line }; }
      let ok = true;
      if (groups.length === 1 && !groups[0].length) groups.pop();
      groups.forEach((g, k) => {
        if (!g.length) { err('comma', (commas[k] || commas[k - 1]).line, 'there is a comma with no argument next to it.'); ok = false; }
        g.forEach((t, j) => {
          if (isWord(t) && isWord(g[j + 1])) { err('comma', t.line, `something is missing between ${t.v} and ${g[j + 1].v}. What separates two arguments?`); ok = false; }
          else if (t.t === 'num' && !NUM.test(t.v) && !OTHER_NUM.test(t.v)) { err('number', t.line, `${t.v} is not written as a number that C++ can read.`); ok = false; }
        });
      });
      return { ok, closed, groups, end: last.line };
    }

    function endStatement(line, a) {
      if (!a.closed) { if (at(';')) i++; return; }
      if (at(';')) { i++; return; }
      const t = toks[i];
      if (t && t.line === a.end && t.t === ')') { err('paren', t.line, 'there is an extra closing parenthesis ).'); recover(t.line); return; }
      if (t && t.line === a.end && [':', ',', '.'].includes(t.v)) { err('semicolon', t.line, `this statement ends with ${t.v} instead of a semicolon ;`); i++; return; }
      if (t && t.t === 'other' && !'{}'.includes(t.v)) { err('unsupported', t.line, 'this practice tool only reads one simple command in each statement.'); recover(t.line); return; }
      err('semicolon', a.end, 'this statement is missing its ending semicolon ;');
    }

    // One plain number, or a message about why this tool cannot read it. Returns null after reporting.
    function number(g, what, line) {
      const t = g[0];
      if (only(g, 'num') && NUM.test(t.v)) {
        if (!/^0\d+$/.test(t.v)) return Number(t.v);
        err('unsupported', t.line, `C++ reads whole numbers that start with an extra 0 in a special way. Write the ${what} without the extra 0.`); return null;
      }
      const names = g.some(x => x.t === 'id');
      err('unsupported', t ? t.line : line, `this practice tool needs a plain number for the ${what}${names ? '. It cannot check names or calculations here.' : ', without signs or calculations.'}`); return null;
    }
    // A known word, or a report. extra covers names that are real in VEXcode but not checked here.
    function known(g, list, what, extra) {
      const t = g[0];
      if (only(g, 'id')) {
        if (list.includes(t.v)) return t.v;
        if (list.includes(t.v.toLowerCase())) { err('case', t.line, `${t.v} has the wrong capitalization. C++ is case-sensitive.`); return null; }
      }
      err('unsupported', t.line, extra && g.some(x => extra.names.includes(x.v)) ? extra.msg : `this practice tool does not know the ${what} written here. Check its spelling against the command reference.`); return null;
    }

    function spin(line, g) {
      if (!g.length) return err('args', line, 'spin has no information about how to move the motor.', 'The arguments of spin go between its parentheses. The command reference shows which ones it uses in this lesson.');
      if (g.length !== 3) return err('unsupported', line, `this practice tool only checks spin with three arguments: a direction, a speed and a speed unit. This one has ${g.length}.`);
      const is = [t => Object.hasOwn(DIRS, t), t => NUM.test(t), t => PERCENT.includes(t)], vals = g.map(x => x.length === 1 ? x[0].v : '');
      if (!is.every((f, k) => f(vals[k])) && is.every(f => vals.some(f))) return err('order', line, 'spin has the arguments it needs, but not in the order it expects.', 'Compare the line with spin in the command reference. Which kind of information comes first, second and third?');
      const dir = known(g[0], Object.keys(DIRS), 'direction');
      let speed = number(g[1], 'speed', line);
      if (speed > 100) { err('unsupported', g[1][0].line, 'this practice tool only checks speeds from 0 to 100 percent.'); speed = null; }
      const unit = known(g[2], PERCENT, 'speed unit', { names: SPEED_UNITS, msg: 'this practice tool only checks speeds in percent. VEXcode has other units too.' });
      if (dir && speed !== null && unit) stmts.push({ type: 'spin', dir: DIRS[dir], speed, line });
    }

    function wait(line, g) {
      if (!g.length) return err('args', line, 'wait does not say how long to wait.', 'The time and its unit go between the parentheses of wait.');
      if (g.length === 1) return err('unsupported', line, 'this practice tool only checks wait with a time and a unit. Without a unit, VEXcode counts in milliseconds, which are much shorter than seconds.');
      if (g.length > 2) return err('unsupported', line, `this practice tool only checks wait with two arguments: a time and a unit. This one has ${g.length}.`);
      if (only(g[0], 'id') && SECONDS.includes(g[0][0].v) && only(g[1], 'num')) return err('order', line, 'wait has the arguments it needs, but not in the order it expects.', 'Compare the line with wait in the command reference. Which comes first, the unit or the number?');
      let seconds = number(g[0], 'time', line);
      if (seconds === 0) { err('unsupported', g[0][0].line, 'this practice tool only checks times greater than 0.'); seconds = null; }
      const unit = known(g[1], SECONDS, 'time unit', { names: ['msec'], msg: 'this practice tool only checks times in seconds. VEXcode can also use milliseconds.' });
      if (seconds !== null && unit) stmts.push({ type: 'wait', seconds, line });
    }

    function stop(line, g) {
      if (!g.length) { stmts.push({ type: 'stop', line }); return; }
      const mode = only(g[0], 'id') && g.length === 1 && STOP_MODES.includes(g[0][0].v);
      err('unsupported', g[0][0].line, 'this practice tool only checks stop() with nothing between the parentheses.' + (mode ? ' You\u2019ll learn about stopping modes in Motors & Drivetrains.' : ' It cannot tell whether this argument would work.'));
    }

    while (i < n) {
      const t = toks[i], line = t.line, next = toks[i + 1];
      if (t.t === ';') { i++; continue; }
      if (t.t === 'open-comment') { err('comment', line, 'this comment starts with /* but never ends with */.'); break; }
      const low = t.v.toLowerCase();
      if (t.t === 'id' && low === 'wait') {
        i++;
        const good = t.v === 'wait';
        if (!good) err('case', line, `the function name ${t.v} has the wrong capitalization. C++ is case-sensitive.`);
        if (!at('(')) { err('punct', line, 'wait should be followed by parentheses ( ) that hold its arguments.'); recover(line); continue; }
        const a = args(toks[i++]);
        if (good && a.ok) wait(line, a.groups);
        endStatement(line, a);
      } else if (t.t === 'id' && low === 'motor1') {
        i++;
        const good = t.v === 'Motor1';
        if (!good) err('case', line, `${t.v} does not match the device name Motor1. C++ is case-sensitive, so the capitalization must match Devices exactly.`);
        if (at('other') && !(toks[i].v === ':' && toks[i + 1] && toks[i + 1].t === 'id')) { err('unsupported', line, 'this practice tool only checks the spin and stop commands of Motor1.'); recover(line); continue; }
        if (!at('.')) { err('punct', line, 'the object name should be followed by a dot and a function name.'); recover(line); continue; }
        i++;
        if (!at('id')) { err('punct', line, 'a function name such as spin or stop should follow the dot.'); recover(line); continue; }
        const fn = toks[i++], name = fn.v.toLowerCase();
        if (name !== 'spin' && name !== 'stop') { err('unsupported', fn.line, `this practice tool only knows the spin and stop member functions. Check the spelling of ${fn.v}.`); recover(fn.line); continue; }
        const fnGood = fn.v === name;
        if (!fnGood) err('case', fn.line, `the function name ${fn.v} has the wrong capitalization. C++ is case-sensitive.`);
        if (!at('(')) { err('punct', fn.line, `${fn.v} should be followed by parentheses ( ).`); recover(fn.line); continue; }
        const a = args(toks[i++]);
        if (good && fnGood && a.ok) (name === 'spin' ? spin : stop)(fn.line, a.groups);
        endStatement(line, a);
      } else {
        if ((low === 'spin' || low === 'stop') && next && next.t === '(') err('name', line, `${t.v} is a member function. Which object should receive this command?`);
        else if (/^(int|void)$/.test(t.v) && next && next.v === 'main' || low === 'vexcodeinit') err('unsupported', line, 'this editor is only for the instructions that go inside main(). VEXcode already provides the code around them, so leave it out here.');
        else if (t.t === 'id' && /^motor\d*$/i.test(t.v) && next && next.t === '.') err('unsupported', line, `this practice project has one motor, named Motor1. ${t.v} is not set up here.`);
        else err('unsupported', line, 'this practice tool only reads Motor1.spin, wait and Motor1.stop commands.');
        recover(line);
      }
    }
    errors.sort((x, y) => x.line - y.line);
    return { errors, stmts };
  }

  /* What Motor1 is asked to do over program time. Commands take no program time; waits do. A wait extends whatever the last
     command asked for, and repeating the same command changes nothing. The first entry has line null while no command was sent. */
  function timeline(stmts) {
    const segs = [{ type: 'stop', line: null, start: 0, dur: 0, waits: [] }];
    let total = 0;
    for (const s of stmts) {
      const now = segs[segs.length - 1];
      if (s.type === 'wait') { now.dur += s.seconds; total += s.seconds; now.waits.push({ line: s.line, seconds: s.seconds }); continue; }
      if (now.line !== null && now.type === s.type && now.dir === s.dir && now.speed === s.speed) continue;
      if (now.line === null && !now.dur) segs.pop();
      segs.push({ ...s, start: total, dur: 0, waits: [] });
    }
    return { segs, total };
  }

  /* Compare requested motion, not the exact list of statements: two waits in a row can equal one longer wait.
     A stop command is still required where the goal has one, so a spin at 0 percent does not count as a stop. */
  function compare(stmts, expected) {
    const same = (a, b) => Math.abs(a - b) < 1e-9;
    const strip = s => { const g = timeline(s).segs; return g.length > 1 && g[0].type === 'stop' && !g[0].dur ? g.slice(1) : g; }; // stopping an unused motor first changes nothing
    const act = strip(stmts), exp = strip(expected);
    if (!stmts.some(s => s.type !== 'wait')) return { kind: 'nocommand', index: 0 };
    if (exp[0].type === 'spin' && act[0].type === 'stop' && act[0].dur) return { kind: 'early', index: 0, line: act[0].waits[0].line };
    for (let k = 0; k < exp.length; k++) {
      const e = exp[k], a = act[k], last = k === exp.length - 1, m = kind => ({ kind, index: k, line: a.line, actual: a, expected: e });
      if (!a) { const p = act[k - 1]; return { kind: last && e.type === 'stop' ? 'nostop' : 'missing', index: k, line: p.waits.length ? p.waits[p.waits.length - 1].line : p.line, expected: e }; }
      if (a.type !== e.type) return m(e.type === 'stop' && a.speed === 0 ? 'zero' : 'type');
      if (!last && !a.dur && act[k + 1]) return { ...m('replaced'), next: act[k + 1].line };
      if (a.dir !== e.dir) return m('dir');
      if (e.type === 'spin' && !same(a.speed, e.speed)) return m('speed');
      if (last) continue;
      if (!a.dur) return { ...m('missing'), index: k, nowait: true };
      if (!same(a.dur, e.dur)) return { ...m(a.waits.length > 1 ? 'held' : 'time'), line: a.waits[a.waits.length - 1].line };
    }
    if (act.length > exp.length) return { kind: 'extra', index: exp.length, line: act[exp.length].line, actual: act[exp.length] };
    return null;
  }

  const api = { tokenize, parse, timeline, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.RLW = window.RLW || {}; window.RLW.checker = api; }
})();
