/* Practice editors for the P1 lesson. Goals, the command reference and no-JS examples are written in the page;
   this file adds an editor, checker, hints and example to each .rlw-stage[data-exercise].
   Student text is only read as a string by lesson-checker.js and shown back with textContent.
   Nothing is executed, compiled, inserted as HTML or sent anywhere. */
(() => {
  'use strict';
  if (typeof window === 'undefined') return;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const spin = (dir, speed) => ({ type: 'spin', dir, speed });
  const wait = seconds => ({ type: 'wait', seconds });
  const stop = () => ({ type: 'stop' });

  const START = 'Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nMotor1.stop();';
  const EXERCISES = {
    debug: {
      start: 'Motor1.spin(forward, 20, percent)\nwait(2, seconds);\nmotor1.stop();',
      expected: [spin('forward', 20), wait(2), stop()],
      solution: START,
      hints: ['Look at where each statement ends.', 'Compare the motor names. Capitalization matters.'],
      success: 'You fixed the two errors. This corrected program sends a spin command, waits two seconds, then sends a stop command.'
    },
    modify: {
      start: START,
      expected: [spin('reverse', 30), wait(1), stop()],
      solution: 'Motor1.spin(reverse, 30, percent);\nwait(1, seconds);\nMotor1.stop();',
      hints: ['The order of the three statements is already right. Only some arguments need to change.', 'Two arguments of spin change: the direction and the speed. One argument of wait changes: the time.'],
      success: 'Your program matches the goal. The motor is told to spin in reverse at 30%, keeps spinning for 1 second, then is told to stop.'
    },
    write: {
      start: '// Write your program here\n',
      expected: [spin('forward', 40), wait(3), stop()],
      solution: 'Motor1.spin(forward, 40, percent);\nwait(3, seconds);\nMotor1.stop();',
      hints: ['First, tell the motor which direction to spin and how fast.', 'Next, wait for the time in the goal. The motor keeps spinning while the Brain waits.', 'Last, tell the motor to stop.'],
      success: 'You wrote a complete program. The motor is told to spin forward at 40%, keeps spinning for 3 seconds, then is told to stop.'
    },
    sequence: {
      start: '// Write your program here\n',
      rows: 11,
      run: true,
      expected: [spin('forward', 30), wait(1), stop(), wait(1), spin('reverse', 20), wait(2), stop()],
      solution: 'Motor1.spin(forward, 30, percent);\nwait(1, seconds);\nMotor1.stop();\n\nwait(1, seconds);\n\nMotor1.spin(reverse, 20, percent);\nwait(2, seconds);\nMotor1.stop();',
      hints: ['Think of the plan in pieces: spin, wait, stop, a stopped pause, then spin, wait, stop.', 'The stopped pause is a wait that happens after the motor has been told to stop.', 'Use blank lines to separate the pieces, so your program is easier to read.'],
      success: 'Your program matches the goal. The motor is told to spin forward at 30% for 1 second, stays stopped for 1 second, spins in reverse at 20% for 2 seconds, then is told to stop.',
    }
  };

  /* Everything below returns [heading, clue, stronger help]. The clue comes first; the stronger help opens on request.
     "Line" always means a line of the editor. Messages never use a statement's position as if it were a line number. */
  const HEAD = {
    syntax: 'Not yet. This would stop the program from compiling:', name: 'Not yet. This would stop the program from compiling:',
    args: 'Not yet. Look at the arguments:', unsupported: 'This practice tool can\u2019t check this line.'
  };
  function explainErrors(errors) {
    const first = errors[0], sure = errors.filter(e => e.cls !== 'unsupported').length, unsure = first.cls === 'unsupported';
    const lines = [HEAD[first.cls], first.msg];
    if (unsure) lines.push('That does not mean the code is wrong. VEXcode is where you find out if it compiles.');
    const more = sure - (unsure ? 0 : 1);
    if (more > 0) lines.push(unsure ? 'The tool also found something to fix on another line.' : `There ${more === 1 ? 'is 1 more thing' : `are ${more} more things`} to fix after that. Fix this one, then check again.`);
    return { kind: unsure ? 'info' : 'error', line: first.line, lines, more: first.more };
  }

  const seconds = x => `${Math.round(x * 100) / 100} ${x === 1 ? 'second' : 'seconds'}`;
  const doing = s => s.type === 'stop' ? 'stopped' : `spinning ${s.dir === 'reverse' ? 'in reverse' : s.dir} at ${Math.round(s.speed * 100) / 100} percent`;
  function describe(m) {
    const L = `Line ${m.line}`, a = m.actual, e = m.expected;
    switch (m.kind) {
      case 'nocommand': return ['No line gives Motor1 a command yet. Which command starts a motor?', 'A wait only pauses the instructions. Look for the command in the reference that names Motor1 and a direction.'];
      case 'early': return [`${L} waits before the motor starts. What is Motor1 doing during that wait?`, 'A motor follows its last command during a wait. At this point it has not been told to spin.'];
      case 'replaced': return [`${L} gives Motor1 a command, and line ${m.next} gives it a new one right away. How long does the motor get to follow the first one?`, 'The Brain sends a command and moves on. Something has to pause the instructions if the motor should keep doing the same thing for a while.'];
      case 'zero': return [`${L} asks the motor to spin at 0 percent. This exercise asks for a stop command.`, 'Look in the command reference for the command that tells the motor to stop.'];
      case 'type': return e.type === 'stop'
        ? [`${L} gives the motor a new spin command. What should the motor be doing at this point in the goal?`, 'Read the goal one step at a time. The motor should be stopped at this point.']
        : [`${L} tells the motor to stop. What should the motor be doing at this point in the goal?`, 'Read the goal one step at a time. The motor should be spinning at this point.'];
      case 'dir': return [`Compare the direction on line ${m.line} with the goal.`, 'The first argument of spin chooses the direction. Read which way the goal asks the motor to turn at this point.'];
      case 'speed': return [`Compare the speed on line ${m.line} with the goal.`, 'The second argument of spin is the requested speed. Read how fast the goal asks the motor to turn at this point.'];
      case 'time': return [`Compare the wait on line ${m.line} with the goal. How long should the motor be ${a.type === 'stop' ? 'stopped' : 'spinning'}?`, `The first argument of wait is the time. Your program keeps the motor ${doing(a)} for ${seconds(a.dur)}.`];
      case 'held': return [`Which command did the motor receive just before the wait on line ${m.line}?`, `The motor follows its last command through every wait until a new command arrives. Your waits add up to ${seconds(a.dur)} of ${a.type === 'stop' ? 'being stopped' : doing(a)}.`];
      case 'nostop': return [`After line ${m.line}, the motor is still following its last command. How should the program end?`, 'When the instructions run out, the motor has still not been told to stop. This exercise asks for a stop command at the end.'];
      case 'missing': return m.nowait
        ? [`The program ends right after line ${m.line}. How long should the motor follow that command?`, 'Something has to pause the instructions while the motor follows its command. Then read what the goal asks for next.']
        : [`The program matches the goal up to line ${m.line}, then ends. What should the motor do next?`, `Read the rest of the goal. Next, the motor should be ${e.type === 'stop' ? 'stopped' : doing(e)}.`];
      default: return [`The goal is already complete before line ${m.line}. What does that line make the motor do?`, 'Compare the end of your program with the end of the goal. Extra commands give the motor extra motion.'];
    }
  }

  /* A textarea with a line number beside every line of source. The numbers live in a hidden copy of the text behind the
     textarea: both wrap the same way, so a wrapped line keeps one number at any width, zoom or text size. The pair grows with
     its text and scrolls as one. The copy is aria-hidden, cannot be selected and is never read back as code. */
  function numbered(ta) {
    const box = h('div', 'rlw-ed'), copy = h('div', 'rlw-ed-lines'); copy.setAttribute('aria-hidden', 'true');
    box.append(copy, ta);
    const marks = {};
    const paint = () => [...copy.children].forEach((row, k) => { for (const name of ['issue', 'run']) row.classList.toggle('is-' + name, marks[name] === k + 1); });
    function refresh() {
      const lines = ta.value.split('\n');
      while (copy.children.length > lines.length) copy.lastChild.remove();
      while (copy.children.length < lines.length) { const row = h('div', 'rlw-ed-line'); row.append(h('span')); copy.append(row); }
      lines.forEach((text, k) => { const span = copy.children[k].firstChild, shown = text || '\u200b'; if (span.textContent !== shown) span.textContent = shown; });
      paint();
    }
    ta.addEventListener('input', refresh); refresh();
    return { box, refresh, mark(name, line) { if ((marks[name] || 0) !== (line || 0)) { marks[name] = line; paint(); } } };
  }

  // Shown code: one element per line, so CSS can number the lines without adding anything to the text.
  function codeBlock(text) {
    const pre = h('pre', 'rlw-code'), code = h('code');
    text.split('\n').forEach((line, k, all) => code.append(h('span', 'rlw-code-line', line + (k < all.length - 1 ? '\n' : ''))));
    pre.append(code); return pre;
  }

  function editor(stage) {
    const cfg = EXERCISES[stage.dataset.exercise]; if (!cfg) return null;
    stage.querySelectorAll('.rlw-nojs').forEach(e => e.remove());
    const id = 'rlw-pr-' + stage.dataset.exercise;
    const goal = [...stage.querySelectorAll('.rlw-goal, .rlw-strip')]; goal.forEach((g, k) => { g.id = `${id}-goal${k || ''}`; });
    const label = h('label', 'rlw-pr-label', 'Your code'); label.htmlFor = id;
    const ta = h('textarea', 'rlw-pr-text');
    ta.id = id; ta.rows = cfg.rows || 5; ta.value = cfg.start; ta.setAttribute('aria-describedby', goal.map(g => g.id).join(' '));
    for (const [k, v] of Object.entries({ spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', wrap: 'soft' })) ta.setAttribute(k, v);
    const ed = numbered(ta);
    const row = h('div', 'rlw-controls');
    const btn = (text, cls) => { const b = h('button', 'rlw-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; row.append(b); return b; };
    const bCheck = btn('Check code', 'rlw-primary'), bHint = btn('Hint'), bReset = btn('Reset');
    const out = h('div', 'rlw-feedback'); out.setAttribute('role', 'status');
    const old = h('p', 'rlw-pr-old', 'You changed the code after this check.'); old.hidden = true;
    const example = h('details', 'rlw-example'); example.append(h('summary', '', 'Show an example'), codeBlock(cfg.solution));
    const parse = () => window.RLW.checker.parse(ta.value);
    const player = cfg.run && window.RLW.programPlayer({
      read() {
        const { errors, stmts } = parse();
        if (errors.length) { const x = explainErrors(errors); return { problem: x.lines }; }
        return stmts.length ? { stmts } : { problem: ['Type your instructions in the editor first.'] };
      },
      onLine: line => ed.mark('run', line)
    });
    stage.append(label, ed.box, row, out, old, ...(player ? [player.el] : []), example);
    let hint = 0;
    function show(kind, lines, more, line) {
      out.dataset.kind = kind; old.hidden = true; ed.mark('issue', line);
      out.replaceChildren(...lines.map((l, k) => { const p = h('p'); p.append(k ? l : h('strong', '', l)); return p; }), ...(more ? [window.RLW.moreHelp(more)] : []));
    }

    bCheck.addEventListener('click', () => {
      const { errors, stmts } = parse();
      if (!errors.length && !stmts.length) return show('info', ['Type your instructions in the editor, then check them.']);
      if (errors.length) { const x = explainErrors(errors); return show(x.kind, x.lines, x.more, x.line); }
      const m = window.RLW.checker.compare(stmts, cfg.expected);
      if (m) {
        const [clue, more] = describe(m);
        const head = ['nostop', 'zero'].includes(m.kind) ? 'The tool can read your program, but it is missing something the exercise asks for.' : 'The tool can read your program, but the motion does not match the goal yet.';
        return show('goal', [head, clue], more, m.line);
      }
      show('success', [cfg.success, ...(stmts.length === cfg.expected.length ? [] : ['Your statements are not the same as the example, but they ask Motor1 for the same motion.'])]);
    });
    bHint.addEventListener('click', () => { const k = hint++ % cfg.hints.length; show('hint', [`Hint ${k + 1} of ${cfg.hints.length}`, cfg.hints[k]]); });
    ta.addEventListener('input', () => { ed.mark('issue', 0); if (out.childNodes.length && out.dataset.kind !== 'hint') old.hidden = false; if (player) player.stale(); });
    bReset.addEventListener('click', () => { ta.value = cfg.start; ed.refresh(); ed.mark('issue', 0); hint = 0; out.replaceChildren(); out.removeAttribute('data-kind'); old.hidden = true; example.open = false; if (player) player.clear(); });
    return { leave() { if (player) player.clear(); } };
  }

  function build(root) {
    const stages = [...root.querySelectorAll('.rlw-stage')], editors = stages.map(editor);
    root.classList.add('is-ready');
    if (stages.length > 1) { // the command reference stays above the stages, so each goal sits directly above its own editor
      root.setAttribute('role', 'group'); root.setAttribute('aria-label', root.dataset.label);
      window.RLW.stepper(root, stages, 'Stage', 'Choose a stage', k => editors.forEach((e, i) => { if (e && i !== k) e.leave(); }));
    }
    root.append(h('p', 'rlw-pr-tip', 'This practice tool only reads the commands in this lesson. It does not compile your code. VEXcode does that.'));
  }

  window.RLW = window.RLW || { widgets: {} };
  window.RLW.widgets = window.RLW.widgets || {};
  window.RLW.widgets['code-practice'] = build;
})();
