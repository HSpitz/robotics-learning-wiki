/* Practice editors for the P1 lesson (debug exercise and independent sequence).
   Student text is only read as a string by lesson-checker.js and shown back with textContent.
   Nothing is executed, compiled, inserted as HTML or sent anywhere. */
(() => {
  'use strict';
  if (typeof window === 'undefined') return;
  const checker = () => window.RLW.checker;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const spin = (dir, speed) => ({ type: 'spin', dir, speed });
  const wait = seconds => ({ type: 'wait', seconds });
  const stop = () => ({ type: 'stop' });

  const EXERCISES = {
    debug: {
      label: 'Debug editor',
      start: 'Motor1.spin(forward, 25, percent)\nwait(2, seconds);\nmotor1.stop();',
      rows: 6,
      expected: [spin('forward', 25), wait(2), stop()],
      solution: 'Motor1.spin(forward, 25, percent);\nwait(2, seconds);\nMotor1.stop();',
      solutionLabel: 'Show the corrected program',
      hints: [
        'Look at where each statement ends.',
        'Compare the motor names. Capitalization matters.',
        'Compare each line with the three statements earlier in the lesson, one character at a time.'
      ],
      success: 'You fixed the two errors. This corrected program sends a spin command, waits two seconds, then sends a stop command.',
      plan: ['start the motor spinning forward at 25 percent', 'wait two seconds (the motor keeps spinning)', 'stop the motor'],
      goalNote: 'This program is valid, but it is not the goal. The goal is to spin forward at 25% for two seconds, then stop.'
    },
    sequence: {
      label: 'Sequence editor',
      start: '// Write your instructions here\n',
      rows: 12,
      expected: [spin('forward', 30), wait(1), stop(), wait(1), spin('reverse', 20), wait(2), stop()],
      solution: 'Motor1.spin(forward, 30, percent);\nwait(1, seconds);\nMotor1.stop();\n\nwait(1, seconds);\n\nMotor1.spin(reverse, 20, percent);\nwait(2, seconds);\nMotor1.stop();',
      solutionLabel: 'Show an example solution (try it yourself first)',
      hints: [
        'Think of the plan in pieces: spin, wait, stop, a stopped pause, then spin, wait, stop.',
        'The stopped pause is a wait that happens after the motor has been told to stop.',
        'Match each piece of the plan in the diagram to one statement, in the same order.'
      ],
      success: 'Your sequence matches the plan. The motor spins forward at 30% for 1 second, is stopped for 1 second, spins in reverse at 20% for 2 seconds, then stops.',
      plan: ['start spinning forward at 30 percent', 'let it run for 1 second (the Brain waits)', 'stop the motor', 'pause with the motor stopped for 1 second (the Brain waits)', 'start spinning in reverse at 20 percent', 'let it run for 2 seconds (the Brain waits)', 'stop the motor at the end'],
      goalNote: 'This program is valid, but it does not match the goal diagram yet.'
    }
  };

  function describe(m, cfg) {
    const n = m.index + 1;
    if (m.kind === 'missing') {
      if (m.index === 0) return 'The editor has no commands yet. Write the first instruction of the plan.';
      if (cfg === EXERCISES.sequence && m.index === 3 && m.expected.type === 'wait') return `Your sequence ends early. After the motor stops, what happens during the stopped pause?`;
      return `Your sequence ends early. After statement ${m.index}, the plan still needs to ${cfg.plan[m.index]}.`;
    }
    if (m.kind === 'extra') return 'There are extra statements after the plan is complete. Remove anything that is not part of the goal.';
    if (m.kind === 'type') {
      if (cfg === EXERCISES.sequence && m.index === 2 && m.actual.type === 'wait') return 'The motor needs to stop before the one-second pause.';
      return `Statement ${n} is not the kind of command the plan needs there. At this point, the plan should ${cfg.plan[m.index]}.`;
    }
    if (m.kind === 'dir') return `Statement ${n}: check the direction against the goal.`;
    if (m.kind === 'speed') return `Statement ${n}: check the speed percent against the goal.`;
    if (m.kind === 'time') return `Statement ${n}: check the wait time against the goal. The plan should ${cfg.plan[m.index]}.`;
    return 'Check your sequence against the goal.';
  }

  function build(root) {
    const id = root.dataset.exercise || 'debug';
    const cfg = EXERCISES[id];
    if (!cfg || !window.RLW || !window.RLW.checker) return;
    root.textContent = '';
    root.classList.add('rlw-practice');
    const uid = 'rlw-pr-' + id;
    let hintIndex = 0;

    const ta = h('textarea', 'rlw-pr-text');
    ta.id = uid + '-text'; ta.rows = cfg.rows; ta.value = cfg.start;
    ta.setAttribute('spellcheck', 'false'); ta.setAttribute('autocomplete', 'off'); ta.setAttribute('autocapitalize', 'off'); ta.setAttribute('autocorrect', 'off'); ta.setAttribute('wrap', 'off');
    ta.setAttribute('aria-label', cfg.label + ': C++ practice code');
    const bCheck = h('button', 'rlw-ex-btn rlw-ex-primary', id === 'debug' ? 'Check code' : 'Check sequence'); bCheck.type = 'button';
    const bHint = h('button', 'rlw-ex-btn', 'Hint'); bHint.type = 'button';
    const bReset = h('button', 'rlw-ex-btn', 'Reset'); bReset.type = 'button';
    const row = h('div', 'rlw-ex-controls'); row.append(bCheck, bHint, bReset);
    const fb = h('div', 'rlw-pr-fb'); fb.setAttribute('role', 'status'); fb.setAttribute('aria-live', 'polite');
    const tip = h('p', 'rlw-pr-tip', 'Practice checker for these commands; VEXcode is where you compile real C++.');
    const rev = h('details', 'rlw-pr-reveal');
    rev.appendChild(h('summary', '', cfg.solutionLabel));
    const pre = h('pre'); const code = h('code', '', cfg.solution); pre.appendChild(code); rev.appendChild(pre);
    root.append(ta, row, fb, rev, tip);

    function show(kind, lines) {
      fb.textContent = '';
      fb.dataset.kind = kind;
      lines.forEach((l, k) => { const p = h('p', k === 0 ? 'rlw-pr-lead' : '', l); fb.appendChild(p); });
    }

    function check() {
      const text = ta.value;
      const { errors, stmts } = checker().parse(text);
      if (!text.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').trim()) {
        show('info', ['Type your instructions in the editor, then check them.']); return;
      }
      if (errors.length) {
        const first = errors[0];
        const more = errors.length - 1;
        // Only these kinds are certain C++ errors; the others may be valid C++ that this small checker does not cover.
        const compileError = ['semicolon', 'case', 'paren', 'punct'].includes(first.kind);
        const count = errors.length === 1 ? '1 thing' : `${errors.length} things`;
        const lead = `Not yet. There ${errors.length === 1 ? 'is' : 'are'} ${count} to fix. ` + (compileError ? 'This one would stop the program from compiling:' : 'This one does not match the commands this exercise checks:');
        const lines = [lead, first.msg];
        if (more > 0) lines.push(`There ${more === 1 ? 'is 1 more thing' : `are ${more} more things`} to fix after that. Fix this one, then check again.`);
        show('error', lines); return;
      }
      const mismatch = checker().compare(stmts, cfg.expected);
      if (!mismatch) { show('success', [cfg.success]); return; }
      show('goal', ['Close, but not the goal yet. ' + (id === 'debug' ? 'The code is well-formed, but it does not do what the goal says.' : 'Your instructions are well-formed, but they do not match the plan yet.'), describe(mismatch, cfg)]);
    }
    bCheck.addEventListener('click', check);
    bHint.addEventListener('click', () => {
      show('hint', [`Hint ${Math.min(hintIndex + 1, cfg.hints.length)} of ${cfg.hints.length}`, cfg.hints[Math.min(hintIndex, cfg.hints.length - 1)]]);
      hintIndex++;
    });
    bReset.addEventListener('click', () => { ta.value = cfg.start; hintIndex = 0; fb.textContent = ''; delete fb.dataset.kind; rev.open = false; ta.focus(); });
    root.rlwPractice = { ta, check };
  }

  (window.RLW = window.RLW || { widgets: {} });
  window.RLW.widgets = window.RLW.widgets || {};
  window.RLW.widgets['code-practice'] = build;
})();
