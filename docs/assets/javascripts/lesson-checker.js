/* Practice checker for the P1 lesson. Pure functions only: student text is tokenized and compared as data.
   It is never evaluated, compiled, sent anywhere or inserted as HTML. It recognizes only these commands:
     Motor1.spin(forward|reverse, number, percent|pct);   wait(number, seconds);   Motor1.stop();           */
(() => {
  'use strict';
  const NUM = /^(\d+\.?\d*|\.\d+)$/;

  function tokenize(src) {
    const toks = [];
    const n = src.length;
    let i = 0, line = 1;
    while (i < n) {
      const c = src[i];
      if (c === '\n') { line++; i++; continue; }
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') {
        const e = src.indexOf('*/', i + 2);
        const end = e < 0 ? n : e + 2;
        for (let k = i; k < end; k++) if (src[k] === '\n') line++;
        i = end; continue;
      }
      if (/[A-Za-z_]/.test(c)) {
        let j = i + 1;
        while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
        toks.push({ t: 'id', v: src.slice(i, j), line }); i = j; continue;
      }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        let j = i;
        while (j < n && /[0-9.]/.test(src[j])) j++;
        toks.push({ t: 'num', v: src.slice(i, j), line }); i = j; continue;
      }
      if ('.,;()'.includes(c)) { toks.push({ t: c, v: c, line }); i++; continue; }
      toks.push({ t: 'other', v: c, line }); i++;
    }
    return toks;
  }

  function parse(src) {
    const toks = tokenize(String(src));
    const errors = [], stmts = [];
    const n = toks.length;
    let i = 0;
    const err = (kind, line, msg) => { if (!errors.some(e => e.line === line && e.kind === kind)) errors.push({ kind, line, msg }); };
    const recover = line => { while (i < n && toks[i].t !== ';' && toks[i].line === line) i++; if (i < n && toks[i].t === ';') i++; };

    function args(open) {
      // Collect argument token groups after '(' up to ')'. Returns {groups, closed, closeLine}.
      const groups = [[]];
      let closed = false, closeLine = open.line;
      while (i < n) {
        const t = toks[i];
        if (t.t === ')') { closed = true; closeLine = t.line; i++; break; }
        if (t.t === ';') break;
        if (t.t === '(') { groups[groups.length - 1].push(t); i++; continue; }
        if (t.t === ',') { groups.push([]); i++; continue; }
        groups[groups.length - 1].push(t); closeLine = t.line; i++;
      }
      if (groups.length === 1 && groups[0].length === 0) groups.pop();
      return { groups, closed, closeLine };
    }

    function endStatement(line, closed) {
      if (!closed) { err('paren', line, `Line ${line}: a closing parenthesis ) seems to be missing.`); recover(line); return false; }
      if (i < n && toks[i].t === ';') { i++; return true; }
      err('semicolon', line, `Line ${line}: this statement is missing its ending semicolon ;`);
      return false;
    }

    function spin(line, name, a) {
      let ok = true;
      if (a.groups.length !== 3) {
        err('args', line, `Line ${line}: spin needs three arguments separated by commas: direction, speed and speed unit.`);
        return;
      }
      const [d, s, u] = a.groups;
      if (d.length === 1 && d[0].t === 'num' && s.length === 1 && s[0].t === 'id') {
        err('order', line, `Line ${line}: the arguments are in a different order than spin expects (direction, then speed, then unit).`);
        return;
      }
      let dir = null, speed = null, unit = null;
      if (d.length === 1 && d[0].t === 'id' && (d[0].v === 'forward' || d[0].v === 'reverse')) dir = d[0].v;
      else if (d.length === 1 && d[0].t === 'id' && /^(forward|reverse)$/i.test(d[0].v)) { err('case', line, `Line ${line}: the direction name has the wrong capitalization. C++ is case-sensitive.`); ok = false; }
      else { err('args', line, `Line ${line}: the first argument of spin should be a direction such as forward or reverse.`); ok = false; }
      if (s.length === 1 && s[0].t === 'num' && NUM.test(s[0].v)) {
        speed = Number(s[0].v);
        if (speed > 100) { err('args', line, `Line ${line}: a speed in percent should be between 0 and 100 in this lesson.`); ok = false; }
      } else { err('args', line, `Line ${line}: the second argument of spin should be a speed number.`); ok = false; }
      if (u.length === 1 && u[0].t === 'id' && (u[0].v === 'percent' || u[0].v === 'pct')) unit = 'percent';
      else if (u.length === 1 && u[0].t === 'id' && /^(percent|pct)$/i.test(u[0].v)) { err('case', line, `Line ${line}: the speed unit has the wrong capitalization. C++ is case-sensitive.`); ok = false; }
      else { err('args', line, `Line ${line}: the third argument of spin should be the speed unit, percent.`); ok = false; }
      if (ok) stmts.push({ type: 'spin', dir, speed, line });
    }

    function wait(line, a) {
      if (a.groups.length !== 2) { err('args', line, `Line ${line}: wait needs two arguments separated by a comma: a time and its unit.`); return; }
      const [t, u] = a.groups;
      if (t.length === 1 && t[0].t === 'id' && u.length === 1 && u[0].t === 'num') { err('order', line, `Line ${line}: the arguments are in a different order than wait expects (time, then unit).`); return; }
      let ok = true, seconds = null;
      if (t.length === 1 && t[0].t === 'num' && NUM.test(t[0].v) && Number(t[0].v) > 0) seconds = Number(t[0].v);
      else { err('args', line, `Line ${line}: the first argument of wait should be a time greater than zero.`); ok = false; }
      if (u.length === 1 && u[0].t === 'id' && u[0].v === 'seconds') { /* ok */ }
      else if (u.length === 1 && u[0].t === 'id' && /^seconds$/i.test(u[0].v)) { err('case', line, `Line ${line}: the time unit has the wrong capitalization. C++ is case-sensitive.`); ok = false; }
      else { err('args', line, `Line ${line}: this lesson uses seconds as the time unit for wait.`); ok = false; }
      if (ok) stmts.push({ type: 'wait', seconds, line });
    }

    while (i < n) {
      const t = toks[i];
      if (t.t === ';') { i++; continue; }
      const line = t.line;
      if (t.t !== 'id') {
        err('unknown', line, `Line ${line}: this practice checker only recognizes Motor1.spin, wait and Motor1.stop commands. Other C++ can be valid, but it is not checked here.`);
        recover(line); continue;
      }
      const low = t.v.toLowerCase();
      if (low === 'wait') {
        i++;
        let caseOk = t.v === 'wait';
        if (!caseOk) err('case', line, `Line ${line}: the function name wait has the wrong capitalization. C++ is case-sensitive.`);
        if (!(i < n && toks[i].t === '(')) { err('punct', line, `Line ${line}: wait should be followed by parentheses ( ) that hold its arguments.`); recover(line); continue; }
        const open = toks[i++];
        const a = args(open);
        if (caseOk) wait(line, a); else if (a.closed) { /* name error already reported */ }
        endStatement(line, a.closed);
      } else if (low === 'motor1') {
        i++;
        const nameOk = t.v === 'Motor1';
        if (!nameOk) err('case', line, `Line ${line}: this name does not match the device name Motor1. C++ is case-sensitive, so the capitalization must match Devices exactly.`);
        if (!(i < n && toks[i].t === '.')) { err('punct', line, `Line ${line}: the object name should be followed by a dot and a function name.`); recover(line); continue; }
        i++;
        if (!(i < n && toks[i].t === 'id')) { err('punct', line, `Line ${line}: a function name such as spin or stop should follow the dot.`); recover(line); continue; }
        const fn = toks[i++];
        const flow = fn.v.toLowerCase();
        if (flow !== 'spin' && flow !== 'stop') { err('unknown', line, `Line ${line}: this practice checker only knows the spin and stop member functions of Motor1.`); recover(line); continue; }
        const fnOk = fn.v === flow;
        if (!fnOk) err('case', line, `Line ${line}: the function name ${flow} has the wrong capitalization. C++ is case-sensitive.`);
        if (!(i < n && toks[i].t === '(')) { err('punct', line, `Line ${line}: ${flow} should be followed by parentheses ( ).`); recover(line); continue; }
        const open = toks[i++];
        const a = args(open);
        if (nameOk && fnOk) {
          if (flow === 'spin') spin(line, fn.v, a);
          else if (a.groups.length) err('args', line, `Line ${line}: in this lesson stop has empty parentheses.`);
          else stmts.push({ type: 'stop', line });
        }
        endStatement(line, a.closed);
      } else {
        err('unknown', line, `Line ${line}: this practice checker does not recognize that name. It only checks Motor1.spin, wait and Motor1.stop. Other C++ can be valid, but it is not checked here.`);
        recover(line);
      }
    }
    errors.sort((x, y) => x.line - y.line);
    return { errors, stmts };
  }

  /* Compare parsed statements with an expected list. Returns null if they match, otherwise the first mismatch. */
  function compare(stmts, expected) {
    const same = (a, b) => Math.abs(a - b) < 1e-9;
    for (let k = 0; k < expected.length; k++) {
      const e = expected[k], a = stmts[k];
      if (!a) return { index: k, kind: 'missing', expected: e };
      if (a.type !== e.type) return { index: k, kind: 'type', expected: e, actual: a };
      if (e.type === 'spin') {
        if (a.dir !== e.dir) return { index: k, kind: 'dir', expected: e, actual: a };
        if (!same(a.speed, e.speed)) return { index: k, kind: 'speed', expected: e, actual: a };
      }
      if (e.type === 'wait' && !same(a.seconds, e.seconds)) return { index: k, kind: 'time', expected: e, actual: a };
    }
    if (stmts.length > expected.length) return { index: expected.length, kind: 'extra', actual: stmts[expected.length] };
    return null;
  }

  const api = { tokenize, parse, compare };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') { window.RLW = window.RLW || {}; window.RLW.checker = api; }
})();
