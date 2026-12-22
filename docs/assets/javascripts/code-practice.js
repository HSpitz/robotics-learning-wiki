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

  const START = 'Motor1.spin(forward, 25, percent);\nwait(2, seconds);\nMotor1.stop();';
  const EXERCISES = {
    debug: {
      start: 'Motor1.spin(forward, 25, percent)\nwait(2, seconds);\nmotor1.stop();',
      expected: [spin('forward', 25), wait(2), stop()],
      solution: START,
      hints: ['Look at where each statement ends.', 'Compare the motor names. Capitalization matters.'],
      success: 'You fixed the two errors. This corrected program sends a spin command, waits two seconds, then sends a stop command.',
      plan: ['start the motor spinning forward at 25 percent', 'wait two seconds while the motor keeps spinning', 'stop the motor']
    },
    modify: {
      start: START,
      expected: [spin('reverse', 30), wait(1), stop()],
      solution: 'Motor1.spin(reverse, 30, percent);\nwait(1, seconds);\nMotor1.stop();',
      hints: ['The order of the three statements is already right. Only some arguments need to change.', 'Two arguments of spin change: the direction and the speed. One argument of wait changes: the time.'],
      success: 'Your program matches the goal. The motor is told to spin in reverse at 30%, keeps spinning for 1 second, then is told to stop.',
      plan: ['start the motor spinning in reverse at 30 percent', 'wait 1 second while the motor keeps spinning', 'stop the motor']
    },
    write: {
      start: '// Write your program here\n',
      expected: [spin('forward', 40), wait(3), stop()],
      solution: 'Motor1.spin(forward, 40, percent);\nwait(3, seconds);\nMotor1.stop();',
      hints: ['First, tell the motor which direction to spin and how fast.', 'Next, wait for the time in the goal. The motor keeps spinning while the Brain waits.', 'Last, tell the motor to stop.'],
      success: 'You wrote a complete program. The motor is told to spin forward at 40%, keeps spinning for 3 seconds, then is told to stop.',
      plan: ['start the motor spinning forward at 40 percent', 'wait 3 seconds while the motor keeps spinning', 'stop the motor']
    },
    sequence: {
      start: '// Write your program here\n',
      rows: 11,
      expected: [spin('forward', 30), wait(1), stop(), wait(1), spin('reverse', 20), wait(2), stop()],
      solution: 'Motor1.spin(forward, 30, percent);\nwait(1, seconds);\nMotor1.stop();\n\nwait(1, seconds);\n\nMotor1.spin(reverse, 20, percent);\nwait(2, seconds);\nMotor1.stop();',
      hints: ['Think of the plan in pieces: spin, wait, stop, a stopped pause, then spin, wait, stop.', 'The stopped pause is a wait that happens after the motor has been told to stop.', 'Use blank lines to separate the pieces, so your program is easier to read.'],
      success: 'Your program matches the goal. The motor is told to spin forward at 30% for 1 second, stays stopped for 1 second, spins in reverse at 20% for 2 seconds, then is told to stop.',
      plan: ['start spinning forward at 30 percent', 'wait 1 second while the motor keeps spinning', 'stop the motor', 'wait 1 second with the motor stopped', 'start spinning in reverse at 20 percent', 'wait 2 seconds while the motor keeps spinning', 'stop the motor'],
      typeNotes: { 2: { wait: 'The motor needs to stop before the one-second pause.' }, 3: { spin: 'The motor needs to stay stopped for one second before it spins in reverse.' } }
    }
  };

  function describe(m, cfg) {
    const n = m.index + 1, plan = cfg.plan[m.index];
    if (m.kind === 'missing') return `Your program ends early. After statement ${m.index}, it still needs to ${plan}.`;
    if (m.kind === 'extra') return 'There are extra statements after the goal is complete. Remove anything that is not part of the goal.';
    if (m.kind === 'type') return cfg.typeNotes?.[m.index]?.[m.actual.type] || `Statement ${n} is not the kind of command the goal needs there. At this point, the program should ${plan}.`;
    return `Statement ${n}: compare the ${{ dir: 'direction', speed: 'speed', time: 'wait time' }[m.kind]} with the goal.`;
  }

  function editor(stage) {
    const cfg = EXERCISES[stage.dataset.exercise]; if (!cfg) return;
    stage.querySelectorAll('.rlw-nojs').forEach(e => e.remove());
    const id = 'rlw-pr-' + stage.dataset.exercise;
    const goal = stage.querySelector('.rlw-goal'); goal.id = id + '-goal';
    const label = h('label', 'rlw-pr-label', 'Your code'); label.htmlFor = id;
    const ta = h('textarea', 'rlw-pr-text');
    ta.id = id; ta.rows = cfg.rows || 5; ta.value = cfg.start; ta.setAttribute('aria-describedby', goal.id);
    for (const [k, v] of Object.entries({ spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', wrap: 'soft' })) ta.setAttribute(k, v);
    const row = h('div', 'rlw-controls');
    const btn = (text, cls) => { const b = h('button', 'rlw-btn' + (cls ? ' ' + cls : ''), text); b.type = 'button'; row.append(b); return b; };
    const bCheck = btn('Check code', 'rlw-primary'), bHint = btn('Hint'), bReset = btn('Reset');
    const out = h('div', 'rlw-feedback'); out.setAttribute('role', 'status');
    const example = h('details', 'rlw-example'); const pre = h('pre'); pre.append(h('code', '', cfg.solution)); example.append(h('summary', '', 'Show an example'), pre);
    stage.append(label, ta, row, out, example);
    let hint = 0;
    const show = (kind, ...lines) => { out.dataset.kind = kind; out.replaceChildren(...lines.map((l, k) => { const p = h('p'); p.append(k ? l : h('strong', '', l)); return p; })); };

    bCheck.addEventListener('click', () => {
      const { errors, stmts } = window.RLW.checker.parse(ta.value);
      if (!errors.length && !stmts.length) return show('info', 'Type your instructions in the editor, then check them.');
      if (errors.length) {
        const first = errors[0], more = errors.length - 1;
        // Only these kinds are certain C++ errors; the others may be valid C++ that this small checker does not cover.
        const compileError = ['semicolon', 'case', 'paren', 'punct'].includes(first.kind);
        const lines = ['Not yet. ' + (compileError ? 'This would stop the program from compiling:' : 'This does not match the commands this exercise checks:'), first.msg];
        if (more) lines.push(`There ${more === 1 ? 'is 1 more thing' : `are ${more} more things`} to fix after that. Fix this one, then check again.`);
        return show('error', ...lines);
      }
      const mismatch = window.RLW.checker.compare(stmts, cfg.expected);
      if (mismatch) return show('goal', 'The commands are written correctly, but the program does not match the goal yet.', describe(mismatch, cfg));
      show('success', cfg.success);
    });
    bHint.addEventListener('click', () => { const k = hint++ % cfg.hints.length; show('hint', `Hint ${k + 1} of ${cfg.hints.length}`, cfg.hints[k]); });
    bReset.addEventListener('click', () => { ta.value = cfg.start; hint = 0; out.replaceChildren(); out.removeAttribute('data-kind'); example.open = false; });
  }

  function build(root) {
    const stages = [...root.querySelectorAll('.rlw-stage')];
    stages.forEach(editor); root.classList.add('is-ready');
    if (stages.length > 1) {
      const ref = root.querySelector('.rlw-ref');
      root.setAttribute('role', 'group'); root.setAttribute('aria-label', root.dataset.label);
      const list = h('div', 'rlw-steps'); list.setAttribute('role', 'group'); list.setAttribute('aria-label', 'Choose a stage');
      const tabs = stages.map((st, k) => { const b = h('button', 'rlw-btn', `${k + 1}. ${st.dataset.name}`); b.type = 'button'; b.addEventListener('click', () => pager.show(k)); list.append(b); return b; });
      const pager = window.RLW.pager(stages, 'Stage', k => {
        tabs.forEach((t, i) => { if (i === k) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); });
        stages[k].querySelector('.rlw-pr-label').before(ref); // the reference always sits directly above the visible editor
      });
      root.prepend(list); root.append(pager.nav); pager.show(0);
    }
    root.append(h('p', 'rlw-pr-tip', 'This practice checker only knows the commands in this lesson. VEXcode is where you compile real C++.'));
  }

  window.RLW = window.RLW || { widgets: {} };
  window.RLW.widgets = window.RLW.widgets || {};
  window.RLW.widgets['code-practice'] = build;
})();
