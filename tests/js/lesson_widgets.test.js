// Node tests for the pure logic behind the P1 lesson widgets: `node tests/js/lesson_widgets.test.js`
const assert = require('assert');
const path = require('path');
const js = f => require(path.join(__dirname, '../../docs/assets/javascripts', f));
const checker = js('lesson-checker.js');
const explorer = js('motor-explorer.js');

const kinds = src => checker.parse(src).errors.map(e => `${e.kind}:${e.line}`);
const OK = 'Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nMotor1.stop();';

// --- checker: certain C++ errors keep their exact line, and nothing else is reported with them
const cls = src => checker.parse(src).errors.map(e => `${e.cls}:${e.line}`);
const msg = src => checker.parse(src).errors[0].msg;
assert.deepStrictEqual(kinds(OK), []);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 20, percent)\nwait(2, seconds);\nmotor1.stop();'), ['semicolon:1', 'case:3']);
for (const [src, want] of [
  ['Motor1.spin(forward, 20, percent)\nwait(2, seconds);\nMotor1.stop();', 'semicolon:1'],
  ['Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nmotor1.stop();', 'case:3'],
  ['Motor1.spin(forward, 20, percent;', 'paren:1'], ['wait(2, seconds\nMotor1.stop();', 'paren:1'], ['wait(2, seconds));', 'paren:1'],
  ['Motor1.stop(brake;', 'paren:1'], ['Motor1.stop(brake)', 'semicolon:1 unsupported:1'],
  ['Motor1.spin(forward 20, percent);', 'comma:1'], ['Motor1.spin(forward, , percent);', 'comma:1'], ['wait(2, seconds,);', 'comma:1'],
  ['wait(2, seconds):', 'semicolon:1'], ['wait(2, seconds) wait(1, seconds);', 'semicolon:1'], ['Motor1.stop;', 'punct:1'], ['Motor1 stop();', 'punct:1'], ['Motor1:stop();', 'punct:1'],
  ['wait(2seconds);', 'number:1'], ['wait(1.2.3, seconds);', 'number:1'], ['wait(1, seconds);\n/* note\nMotor1.stop();', 'comment:2'],
  ['Wait(2, seconds);', 'case:1'], ['Motor1.Stop();', 'case:1'], ['Motor1.spin(Forward, 20, percent);', 'case:1'], ['spin(forward, 20, percent);', 'name:1'],
  ['Motor1.spin(20, forward, percent);', 'order:1'], ['wait(seconds, 2);', 'order:1'], ['Motor1.spin();', 'args:1'], ['wait();', 'args:1'],
  // the line is the one with the mistake, not the one where the statement starts
  ['// plan\n\nMotor1.spin(\n  forward,\n  20,\n  Percent\n);', 'case:6'], ['Motor1.spin(\n  forward,\n  20, percent\n)\nwait(1, seconds);', 'semicolon:4'], ['wait(1, seconds);\r\n\r\nmotor1.stop();', 'case:3'],
]) { const got = kinds(src).join(' '); assert.ok(got.split(' ').sort().join(' ') === want, `${JSON.stringify(src)}: ${got}, expected ${want}`); assert.ok(!cls(src).every(c => c.startsWith('unsupported')), src); }
// --- checker: valid or possibly valid C++ that this tool does not read is never called wrong
for (const src of ['Motor1.stop(brake);', 'Motor1.stop(coast);', 'Motor1.stop(hold);', 'Motor1.stop(5);', 'Motor1.stop(brakeType::hold);', 'Motor1.spin(forward);', 'Motor1.spin(forward, 100, rpm);', 'Motor1.spin(forward, 6, volt);',
  'Motor1.spin(forward, -20, percent);', 'Motor1.spin(forward, 150, percent);', 'Motor1.spin(forward, (10 + 10), percent);', 'Motor1.spin(forward, speed, percent);', 'Motor1.spin(forward, 2e1, percent);', 'Motor1.spin(forward, 020, percent);',
  'wait(2);', 'wait(200, msec);', 'wait(0, seconds);', 'Motor1.setVelocity(20, percent);', 'Motor1.spinFor(2, turns);', 'int main() { }', 'vexcodeInit();', 'int speed = 20;', 'while (true) {', 'Brain.Screen.print("a; b)");', 'Motor2.stop();', '#include "vex.h"']) {
  assert.deepStrictEqual(cls(src), ['unsupported:1'], `${src}: ${kinds(src)}`);
  assert.ok(!/\b(wrong|error|invalid|incorrect|not valid)\b/i.test(msg(src)), msg(src)); assert.deepStrictEqual(checker.parse(src).stmts, [], src);
}
const STOP = 'this practice tool only checks stop() with nothing between the parentheses.';
assert.strictEqual(msg('Motor1.stop(brake);'), `Line 1: ${STOP} You\u2019ll learn about stopping modes in Motors & Drivetrains.`);
assert.strictEqual(msg('\nMotor1.stop(5);'), `Line 2: ${STOP} It cannot tell whether this argument would work.`, 'an arbitrary argument is not presented as a stopping mode');
assert.deepStrictEqual(kinds('Motor1.stop(constructor);\nMotor1.spin(constructor, 20, percent);'), ['unsupported:1', 'unsupported:2']);
assert.deepStrictEqual(kinds(''), []);
// untrusted text is only data
for (const evil of ['<script>alert(1)</script>', '"; process.exit(1); //', '${1+1} `x`', '"', '/*', 'Motor1.', 'Motor1.spin(', '((((', 'Motor1.spin(forward,20,percent);'.repeat(2000)]) {
  assert.doesNotThrow(() => checker.parse(evil));
}
// --- checker: tolerant formatting and the VEX short names
const loose = '// go\n  Motor1.spin( forward ,\n  20.0, pct ) ;\n\n/* hold */ wait(2.0 , seconds);Motor1.stop();';
assert.deepStrictEqual(kinds(loose), []);
const expected = [{ type: 'spin', dir: 'forward', speed: 20 }, { type: 'wait', seconds: 2 }, { type: 'stop' }];
assert.strictEqual(checker.compare(checker.parse(loose).stmts, expected), null);
assert.strictEqual(checker.compare(checker.parse('Motor1.spin(fwd, 20, pct); wait(2, sec); Motor1.stop();').stmts, expected), null);
// --- checker: comparison by requested motion. Each result names the source line it is about
const against = (src, goal) => { const r = checker.parse(src), m = checker.compare(r.stmts, goal); assert.deepStrictEqual(r.errors, [], src); return m && `${m.kind}:${m.line}`; };
const mism = src => against(src, expected);
assert.strictEqual(mism('// mine\n\nMotor1.spin(reverse, 20, percent);\nwait(2, seconds);\nMotor1.stop();'), 'dir:3');
assert.strictEqual(mism('Motor1.spin(forward, 30, percent);\nwait(2, seconds);\nMotor1.stop();'), 'speed:1');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\n\nwait(3, seconds);\nMotor1.stop();'), 'time:3');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nwait(1, seconds);\nwait(2, seconds);\nMotor1.stop();'), 'held:3');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nMotor1.stop();\nwait(2, seconds);'), 'replaced:1');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nwait(2, seconds);'), 'nostop:2');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);'), 'missing:1');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nMotor1.spin(forward, 0, percent);'), 'zero:3', 'a stop command is a requirement');
assert.strictEqual(mism('wait(1, seconds);\nMotor1.spin(forward, 20, percent);\nwait(2, seconds);\nMotor1.stop();'), 'early:1');
assert.strictEqual(mism('wait(2, seconds);'), 'nocommand:undefined');
assert.strictEqual(mism(OK + '\nMotor1.spin(reverse, 20, percent);'), 'extra:4');
// the same requested motion in other words
for (const same of ['Motor1.spin(forward, 20, percent);\nwait(1, seconds);\nwait(1, seconds);\nMotor1.stop();', 'Motor1.spin(forward, 20, percent);\nwait(0.1, seconds);\nwait(0.2, seconds);\nwait(1.7, seconds);\nMotor1.stop();',
  'Motor1.spin(forward, 20, percent);\nwait(1, seconds);\nMotor1.spin(forward, 20, percent);\nwait(1, seconds);\nMotor1.stop();', 'Motor1.stop();\n' + OK, OK + '\nMotor1.stop();\nwait(1, seconds);']) assert.strictEqual(mism(same), null, same);

// --- the optional challenge, compared and played back
const challenge = [{ type: 'spin', dir: 'forward', speed: 30 }, { type: 'wait', seconds: 1 }, { type: 'stop' }, { type: 'wait', seconds: 1 }, { type: 'spin', dir: 'reverse', speed: 20 }, { type: 'wait', seconds: 2 }, { type: 'stop' }];
const F = 'Motor1.spin(forward, 30, percent);\n', R = 'Motor1.spin(reverse, 20, percent);\n', W1 = 'wait(1, seconds);\n', W2 = 'wait(2, seconds);\n', S = 'Motor1.stop();\n';
assert.strictEqual(against(F + W1 + S + W1 + R + W2 + S, challenge), null);
assert.strictEqual(against(F + W1 + S + W1 + R + W1 + W1 + S, challenge), null);
assert.strictEqual(against(F + W1 + W1 + S + R + W2 + S, challenge), 'held:3');
assert.strictEqual(against(F + W1 + R + W2 + S, challenge), 'type:3');
assert.strictEqual(against(F + W1 + S + R + W2 + S, challenge), 'replaced:3');
assert.strictEqual(against(F + W1 + S + W1 + F + W2 + S, challenge), 'dir:5');
assert.strictEqual(against(F + W1 + S, challenge), 'missing:3');
{
  const { createRun, limit } = js('program-player.js');
  const close = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} vs ${b}`);
  const run = src => createRun(checker, checker.parse(src).stmts, 900);
  let r = run(F + W1 + S + W1 + R + W2 + S);
  assert.strictEqual(r.total, 4);
  assert.deepStrictEqual([0, 0.99, 1, 1.5, 2, 3.9].map(t => { const x = r.at(t); return `${x.line}${x.seg.type}${x.done}`; }), ['2spinfalse', '2spinfalse', '4stopfalse', '4stopfalse', '6spinfalse', '6spinfalse']);
  assert.ok(r.at(4).done && r.at(4).seg.type === 'stop' && r.at(4).line === 7);
  close(r.angle(1), 270, 'forward'); close(r.angle(2), 270, 'still while stopped'); close(r.angle(3), 90, 'reverse turns back'); close(r.angle(4), -90, 'end'); close(r.angle(99), -90, 'nothing after the end');
  // a wrong but supported attempt plays as written, and the last request is kept apart from the end of playback
  r = run(F + W1 + W1 + R + W2); assert.strictEqual(r.at(1.5).seg.dir, 'forward', 'no stop: the second wait still spins'); assert.ok(r.at(4).done && r.at(4).seg.dir === 'reverse');
  assert.deepStrictEqual(r.describe(), ['0 s to 2 s: spin forward at 30%.', '2 s to 4 s: spin in reverse at 20%.', 'At 4 s the program ends. The last command is still spin in reverse at 20%. Motor1 has not been told to stop.']);
  r = run(F + S); assert.ok(r.total === 0 && r.at(0).done); assert.ok(/right away/.test(r.describe()[0]));
  r = run(W1 + F); assert.strictEqual(r.at(0).seg.line, null); assert.ok(/no command yet/.test(r.describe()[0]));
  r = run(W1); assert.ok(/never received a command/.test(r.describe()[1]));
  assert.ok(limit([], 61) && !limit([], 60) && limit(new Array(201).fill({}), 1));
}

// --- a stage's own goal is met only by its own answer
const reverse30 = [{ type: 'spin', dir: 'reverse', speed: 30 }, { type: 'wait', seconds: 1 }, { type: 'stop' }];
assert.strictEqual(checker.compare(checker.parse('Motor1.spin(reverse, 30, percent);\nwait(1, seconds);\nMotor1.stop();').stmts, reverse30), null);
assert.strictEqual(checker.compare(checker.parse(OK).stmts, reverse30).kind, 'dir');

// --- explorer model
const { createModel, DEG_PER_SEC_AT_100, DWELL, STEP_DWELL, SPEEDS } = explorer;
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} vs ${b}`);
const until = (m, dt = 0.01) => { let n = 0; while (m.state.running && n++ < 5000) m.advance(dt); assert.ok(!m.state.running, 'model came to rest'); };
assert.deepStrictEqual(SPEEDS, [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
let m = createModel(), s = m.state;
assert.deepStrictEqual([s.dir, s.speed, s.dur], ['forward', 20, 2], 'defaults match the lesson program');
const RATE = 0.2 * DEG_PER_SEC_AT_100;
assert.strictEqual(s.phase, 'ready'); assert.ok(!m.commanded() && !m.moving()); m.advance(5); near(s.angle, 0, 'ready is still');
// step 1: spin does not wait. The wheel keeps turning at the boundary while program time stays at zero
assert.strictEqual(m.step(), true); assert.strictEqual(s.phase, 'spin'); assert.ok(!s.running && m.between() && m.moving());
m.advance(0.5); near(s.angle, RATE * 0.5, 'wheel turns'); m.advance(30); near(s.angle, RATE * 30.5, 'and keeps turning while the student reads');
near(s.t, 0, 'reading time is not program time'); assert.strictEqual(s.phase, 'spin', 'nothing runs by itself between steps');
// step 2: the wait continues the same motion and advances program time only up to its duration
let held = s.angle; assert.ok(m.step()); assert.strictEqual(s.phase, 'wait'); near(s.angle, held, 'no jump from spin to wait');
m.advance(0.5); near(s.t, 0.5, 'wait advances gradually'); near(s.angle, held + RATE * 0.5, 'motion is continuous');
assert.strictEqual(m.step(), false, 'no re-entrant step'); assert.strictEqual(m.setParam('speed', 50), false, 'no edits while a wait runs');
until(m); near(s.t, 2, 'whole wait'); assert.strictEqual(s.phase, 'wait'); assert.ok(m.between() && m.commanded());
held = s.angle; m.advance(10); near(s.t, 2, 'program time never passes the wait'); near(s.angle, held + RATE * 10, 'wheel still turns after the wait'); assert.strictEqual(s.phase, 'wait', 'stop is not automatic');
// step 3: stop ends the motion and the sequence
held = s.angle; assert.ok(m.step()); assert.strictEqual(s.phase, 'stop'); assert.ok(!m.commanded()); near(s.dwell, 0, 'fresh stop'); m.advance(STEP_DWELL / 2); assert.strictEqual(s.phase, 'stop'); until(m);
assert.strictEqual(s.phase, 'complete'); m.advance(10); near(s.angle, held, 'no motion after stop'); near(s.t, 2, 'stop uses no program time'); assert.strictEqual(m.step(), false); assert.ok(!m.moving());
// an explicit pause freezes the wheel, at a boundary or inside a wait
m = createModel(); s = m.state; m.step(); m.advance(1); assert.ok(m.pause()); held = s.angle; m.advance(5); near(s.angle, held, 'pause at a boundary'); assert.ok(m.commanded() && !m.between()); assert.strictEqual(m.pause(), false);
m.step(); assert.strictEqual(s.phase, 'wait'); m.advance(0.5); m.pause(); held = s.angle; m.advance(5); near(s.t, 0.5, 'pause inside a wait'); near(s.angle, held, 'frozen');
m.step(); assert.strictEqual(s.phase, 'wait'); until(m); near(s.t, 2, 'step resumes the wait'); m.pause(); m.play(); until(m); assert.strictEqual(s.phase, 'complete'); near(s.t, 2, 'play continues from a boundary');
// autoplay: simulated program time only advances in wait
m = createModel(); s = m.state; m.play(); until(m);
assert.strictEqual(s.phase, 'complete'); near(s.t, 2, 'autoplay t'); near(s.angle, RATE * (DWELL + 2), 'autoplay angle');
// one long frame gives the same result as many short ones
m = createModel(); m.play(); m.advance(60); near(m.state.t, 2, 'long frame'); near(m.state.angle, s.angle, 'long frame angle'); assert.strictEqual(m.state.phase, 'complete');
// every speed and both directions
for (const speed of SPEEDS) for (const dir of ['forward', 'reverse']) {
  m = createModel(); m.setParam('speed', speed); m.setParam('dir', dir); m.step(); m.advance(1);
  near(m.state.angle, (dir === 'forward' ? 1 : -1) * speed / 100 * DEG_PER_SEC_AT_100, `${dir} ${speed}`);
}
// reset at a boundary and inside a wait, duration, slow rate
m = createModel(); s = m.state; m.setParam('dir', 'reverse'); m.setParam('dur', 0.5); m.step(); m.advance(1); m.reset(); assert.ok(!m.moving() && s.phase === 'ready'); near(s.angle, 0, 'reset angle'); assert.strictEqual(s.dir, 'reverse', 'reset keeps arguments');
m.step(); m.step(); m.advance(0.1); m.reset(); assert.ok(!s.running && !s.stepping && s.t === 0, 'reset during a wait');
m.setRate(0.5); m.play(); m.advance(DWELL / 0.5 + 0.4); near(s.t, 0.2, 'slow playback advances sim time at half rate');
// replay after complete restarts, keeps arguments
m = createModel(); s = m.state; m.setParam('speed', 50); m.play(); until(m); m.play(); assert.strictEqual(s.phase, 'spin'); assert.strictEqual(s.speed, 50); near(s.angle, 0, 'replay angle');
console.log('lesson widget logic tests passed');
