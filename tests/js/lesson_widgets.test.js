// Node tests for the pure logic behind the P1 lesson widgets: `node tests/js/lesson_widgets.test.js`
const assert = require('assert');
const path = require('path');
const js = f => require(path.join(__dirname, '../../docs/assets/javascripts', f));
const checker = js('lesson-checker.js');
const explorer = js('motor-explorer.js');

const kinds = src => checker.parse(src).errors.map(e => `${e.kind}:${e.line}`);
const OK = 'Motor1.spin(forward, 25, percent);\nwait(2, seconds);\nMotor1.stop();';

// --- checker: syntax
assert.deepStrictEqual(kinds(OK), []);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 25, percent)\nwait(2, seconds);\nmotor1.stop();'), ['semicolon:1', 'case:3']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 25, percent)\nwait(2, seconds);\nMotor1.stop();'), ['semicolon:1']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 25, percent);\nwait(2, seconds);\nmotor1.stop();'), ['case:3']);
assert.deepStrictEqual(kinds('Motor1.spin(25, forward, percent);'), ['order:1']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 25, percent;'), ['paren:1']);
assert.deepStrictEqual(kinds('Motor1.spin(forward, 25);'), ['args:1']);
assert.deepStrictEqual(kinds('wait(0, seconds);'), ['args:1']);
assert.deepStrictEqual(kinds('Motor1.stop(5);'), ['args:1']);
assert.deepStrictEqual(kinds('Wait(2, seconds);'), ['case:1']);
assert.deepStrictEqual(kinds('Motor1.spin(Forward, 25, percent);'), ['case:1']);
assert.deepStrictEqual(kinds('int main() { }'), ['unknown:1']);
assert.deepStrictEqual(kinds(''), []);
// untrusted text is only data
for (const evil of ['<script>alert(1)</script>', '"; process.exit(1); //', '${1+1} `x`', 'Motor1.spin(forward,25,percent);'.repeat(2000)]) {
  assert.doesNotThrow(() => checker.parse(evil));
}
// --- checker: tolerant formatting
const loose = '// go\n  Motor1.spin( forward ,\n  25.0, pct ) ;\n\n/* hold */ wait(2.0 , seconds);Motor1.stop();';
assert.deepStrictEqual(kinds(loose), []);
const expected = [{ type: 'spin', dir: 'forward', speed: 25 }, { type: 'wait', seconds: 2 }, { type: 'stop' }];
assert.strictEqual(checker.compare(checker.parse(loose).stmts, expected), null);
// --- checker: comparison
const mism = src => { const m = checker.compare(checker.parse(src).stmts, expected); return m && `${m.index}:${m.kind}`; };
assert.strictEqual(mism('Motor1.spin(reverse, 25, percent);\nwait(2, seconds);\nMotor1.stop();'), '0:dir');
assert.strictEqual(mism('Motor1.spin(forward, 30, percent);\nwait(2, seconds);\nMotor1.stop();'), '0:speed');
assert.strictEqual(mism('Motor1.spin(forward, 25, percent);\nwait(3, seconds);\nMotor1.stop();'), '1:time');
assert.strictEqual(mism('Motor1.spin(forward, 25, percent);\nMotor1.stop();\nwait(2, seconds);'), '1:type');
assert.strictEqual(mism('Motor1.spin(forward, 25, percent);\nwait(2, seconds);'), '2:missing');
assert.strictEqual(mism(OK + '\nMotor1.stop();'), '3:extra');

// --- a stage's own goal is met only by its own answer
const reverse30 = [{ type: 'spin', dir: 'reverse', speed: 30 }, { type: 'wait', seconds: 1 }, { type: 'stop' }];
assert.strictEqual(checker.compare(checker.parse('Motor1.spin(reverse, 30, percent);\nwait(1, seconds);\nMotor1.stop();').stmts, reverse30), null);
assert.strictEqual(checker.compare(checker.parse(OK).stmts, reverse30).kind, 'dir');

// --- explorer model
const { createModel, DEG_PER_SEC_AT_100, DWELL, STEP_DWELL } = explorer;
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} vs ${b}`);
const until = (m, dt = 0.01) => { let n = 0; while (m.state.running && n++ < 5000) m.advance(dt); assert.ok(!m.state.running, 'model came to rest'); };
const RATE = 0.25 * DEG_PER_SEC_AT_100;
let m = createModel(), s = m.state;
assert.strictEqual(s.phase, 'ready'); assert.ok(!m.commanded() && !m.paused());
// step 1: spin moves visibly, uses no program time, then pauses with the command still active
assert.strictEqual(m.step(), true); assert.strictEqual(s.phase, 'spin'); assert.ok(s.running); near(s.angle, 0, 'no jump on click');
m.advance(0.1); near(s.angle, RATE * 0.1, 'spin preview animates'); near(s.t, 0, 'spin uses no program time');
assert.strictEqual(m.step(), false, 'no re-entrant step'); assert.strictEqual(m.setParam('speed', 50), false, 'no edits while a step runs');
until(m); assert.strictEqual(s.phase, 'spin'); near(s.t, 0, 'still zero'); near(s.preview, RATE * STEP_DWELL, 'preview length');
assert.ok(m.commanded() && m.paused(), 'paused simulation, command still active');
const held = s.angle; m.advance(5); near(s.angle, held, 'a paused simulation is frozen');
// step 2: the wait animates through the selected time and pauses at the boundary
assert.ok(m.step()); assert.strictEqual(s.phase, 'wait'); m.advance(0.5); near(s.t, 0.5, 'wait advances gradually'); near(s.angle, held + RATE * 0.5, 'wheel turns during wait');
until(m); assert.strictEqual(s.phase, 'wait'); near(s.t, 2, 'whole wait'); assert.ok(m.commanded() && m.paused(), 'motor command outlives the wait');
// step 3: stop, then complete
const end = s.angle; assert.ok(m.step()); assert.strictEqual(s.phase, 'stop'); assert.ok(!m.commanded()); until(m);
assert.strictEqual(s.phase, 'complete'); near(s.angle, end, 'no motion after stop'); near(s.t, 2, 'stop uses no program time'); assert.strictEqual(m.step(), false);
// an interrupted step resumes the same statement; Play continues from a step boundary
m = createModel(); s = m.state; m.step(); until(m); m.step(); m.advance(0.5); m.pause(); m.advance(5); near(s.t, 0.5, 'paused mid-step');
m.step(); assert.strictEqual(s.phase, 'wait'); until(m); near(s.t, 2, 'step resumed'); m.play(); until(m); assert.strictEqual(s.phase, 'complete'); near(s.t, 2, 'play after steps');
// autoplay: simulated program time only advances in wait
m = createModel(); s = m.state; m.play(); until(m);
assert.strictEqual(s.phase, 'complete'); near(s.t, 2, 'autoplay t'); near(s.angle - s.preview, RATE * 2, 'autoplay angle'); near(s.preview, RATE * DWELL, 'autoplay preview');
// one long frame gives the same result as many short ones
m = createModel(); m.play(); m.advance(60); near(m.state.t, 2, 'long frame'); assert.strictEqual(m.state.phase, 'complete');
// pause mid-wait
m = createModel(); s = m.state; m.play(); m.advance(DWELL); m.advance(0.5); near(s.t, 0.5, 'mid-wait'); m.pause(); m.advance(5); near(s.t, 0.5, 'paused');
// reverse, speed, duration, reset, slow rate
m = createModel(); s = m.state; m.setParam('dir', 'reverse'); m.setParam('speed', 40); m.setParam('dur', 0.5);
m.play(); until(m); near(s.angle - s.preview, -0.4 * DEG_PER_SEC_AT_100 * 0.5, 'reverse 40%');
m.reset(); assert.strictEqual(s.dir, 'reverse'); near(s.angle, 0, 'reset angle'); near(s.t, 0, 'reset time');
m.step(); m.advance(0.1); m.reset(); assert.ok(!s.running && !s.stepping && s.phase === 'ready', 'reset during a step');
m.setRate(0.5); m.play(); m.advance(DWELL / 0.5 + 0.4); near(s.t, 0.2, 'slow playback advances sim time at half rate');
// replay after complete restarts, keeps arguments
m = createModel(); s = m.state; m.setParam('speed', 50); m.play(); until(m); m.play(); assert.strictEqual(s.phase, 'spin'); assert.strictEqual(s.speed, 50); near(s.angle, 0, 'replay angle');
console.log('lesson widget logic tests passed');
