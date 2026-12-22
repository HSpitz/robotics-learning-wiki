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

// --- explorer model
const { createModel, DEG_PER_SEC_AT_100 } = explorer;
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m}: ${a} vs ${b}`);
let m = createModel(), s = m.state;
assert.strictEqual(s.phase, 'ready');
m.step(); assert.strictEqual(s.phase, 'spin'); near(s.t, 0, 'spin t');
m.step(); assert.strictEqual(s.phase, 'wait'); assert.ok(m.commanded());
m.step(); assert.strictEqual(s.phase, 'stop'); near(s.t, 2, 'stop t'); near(s.angle, 0.25 * DEG_PER_SEC_AT_100 * 2, 'angle');
assert.ok(!m.commanded());
m.step(); assert.strictEqual(s.phase, 'complete'); assert.strictEqual(m.step(), false);
// autoplay: total real time = dwell + wait + dwell; simulated program time only advances in wait
m = createModel(); s = m.state; m.play();
for (let i = 0; i < 1000 && s.playing; i++) m.advance(0.01);
assert.strictEqual(s.phase, 'complete'); near(s.t, 2, 'autoplay t'); near(s.angle, 300 * 2, 'autoplay angle');
// pause mid-wait, no time passes; step completes the remaining wait
m = createModel(); s = m.state; m.play(); m.advance(0.35); m.advance(0.5);
assert.strictEqual(s.phase, 'wait'); near(s.t, 0.5, 'mid-wait');
m.pause(); m.advance(5); near(s.t, 0.5, 'paused');
m.step(); assert.strictEqual(s.phase, 'stop'); near(s.t, 2, 'step finished wait'); near(s.angle, 600, 'angle after step');
// reverse, speed, duration, slow rate
m = createModel(); s = m.state;
m.setParam('dir', 'reverse'); m.setParam('speed', 40); m.setParam('dur', 0.5);
m.step(); m.step(); m.step(); near(s.angle, -0.4 * DEG_PER_SEC_AT_100 * 0.5, 'reverse 40%');
m.reset(); assert.strictEqual(s.dir, 'reverse'); near(s.angle, 0, 'reset angle');
m.setRate(0.5); m.play(); m.advance(0.35 / 0.5 + 0.4); near(s.t, 0.2, 'slow playback advances sim time at half rate');
assert.strictEqual(m.setParam('dur', 3), false, 'edits refused while playing');
// replay after complete restarts, keeps arguments
m = createModel(); s = m.state; m.setParam('speed', 50); m.play(); for (let i = 0; i < 1000 && s.playing; i++) m.advance(0.02);
assert.strictEqual(s.phase, 'complete'); m.play(); assert.strictEqual(s.phase, 'spin'); assert.strictEqual(s.speed, 50); near(s.angle, 0, 'replay angle');
console.log('lesson widget logic tests passed');
