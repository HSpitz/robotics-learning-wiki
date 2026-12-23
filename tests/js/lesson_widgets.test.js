// Node tests for the pure logic behind the P1 lesson widgets: `node tests/js/lesson_widgets.test.js`
const assert = require('assert');
const path = require('path');
const js = f => require(path.join(__dirname, '../../docs/assets/javascripts', f));
const checker = js('lesson-checker.js');
const explorer = js('motor-explorer.js');

const kinds = src => checker.parse(src).errors.map(e => `${e.kind}:${e.line}`);
const OK = 'Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nMotor1.stop();';

// --- checker: syntax
assert.deepStrictEqual(kinds(OK), []);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 20, percent)\nwait(2, seconds);\nmotor1.stop();'), ['semicolon:1', 'case:3']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 20, percent)\nwait(2, seconds);\nMotor1.stop();'), ['semicolon:1']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 20, percent);\nwait(2, seconds);\nmotor1.stop();'), ['case:3']);
assert.deepStrictEqual(kinds('Motor1.spin(20, forward, percent);'), ['order:1']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 20, percent;'), ['paren:1']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 20);'), ['args:1']);
assert.deepStrictEqual(kinds('wait(0, seconds);'), ['args:1']);
assert.deepStrictEqual(kinds('Motor1.stop(5);'), ['args:1']);
assert.deepStrictEqual(kinds('Wait(2, seconds);'), ['case:1']);
assert.deepStrictEqual(kinds('Motor1.spin(Forward, 20, percent);'), ['case:1']);
assert.deepStrictEqual(kinds('int main() { }'), ['unknown:1']);
assert.deepStrictEqual(kinds(''), []);
// untrusted text is only data
for (const evil of ['<script>alert(1)</script>', '"; process.exit(1); //', '${1+1} `x`', 'Motor1.spin(forward,20,percent);'.repeat(2000)]) {
  assert.doesNotThrow(() => checker.parse(evil));
}
// --- checker: tolerant formatting
const loose = '// go\n  Motor1.spin( forward ,\n  20.0, pct ) ;\n\n/* hold */ wait(2.0 , seconds);Motor1.stop();';
assert.deepStrictEqual(kinds(loose), []);
const expected = [{ type: 'spin', dir: 'forward', speed: 20 }, { type: 'wait', seconds: 2 }, { type: 'stop' }];
assert.strictEqual(checker.compare(checker.parse(loose).stmts, expected), null);
// --- checker: comparison
const mism = src => { const m = checker.compare(checker.parse(src).stmts, expected); return m && `${m.index}:${m.kind}`; };
assert.strictEqual(mism('Motor1.spin(reverse, 20, percent);\nwait(2, seconds);\nMotor1.stop();'), '0:dir');
assert.strictEqual(mism('Motor1.spin(forward, 30, percent);\nwait(2, seconds);\nMotor1.stop();'), '0:speed');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nwait(3, seconds);\nMotor1.stop();'), '1:time');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nMotor1.stop();\nwait(2, seconds);'), '1:type');
assert.strictEqual(mism('Motor1.spin(forward, 20, percent);\nwait(2, seconds);'), '2:missing');
assert.strictEqual(mism(OK + '\nMotor1.stop();'), '3:extra');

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
