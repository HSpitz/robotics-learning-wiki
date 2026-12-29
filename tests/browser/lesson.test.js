/* Browser checks for the P1 lesson, Light/Dark toggle and roadmap anchors. Not run by CI (needs Playwright and a browser).
     zensical build --clean, serve the site, then:
     BASE=http://localhost:8765/robotics-learning-wiki/ node tests/browser/lesson.test.js
   BASE can also be a deployed preview. AXE=/path/to/axe.min.js adds axe-core scans in every palette.
   ONLY=explorer runs the sections whose name contains that text, so sections can run in parallel. */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/robotics-learning-wiki/';
const AXE = process.env.AXE && fs.readFileSync(process.env.AXE, 'utf8');
const P1 = BASE + 'programming/topics/p1/', ROADMAP = BASE + 'programming/roadmap/';
const PALETTES = ['Light', 'Dark'], LIGHT = 'rgb(255, 255, 255)', DARK = 'rgb(24, 24, 24)', TOGGLE = '[data-md-component=palette] label:not([hidden])';
let fails = 0, passes = 0;
const ok = (cond, msg) => { if (cond) passes++; else { fails++; console.log('FAIL ' + msg); } };

(async () => {
  const browser = await chromium.launch();
  const open = async (options = {}, url = P1) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
    const page = await context.newPage(); page.setDefaultTimeout(8000); page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') page.errors.push(m.text()); });
    await page.goto(url); await page.waitForLoadState('load'); return page;
  };
  const choose = async (p, name) => { if (await bg(p) !== (name === 'Dark' ? DARK : LIGHT)) await p.locator(TOGGLE).click(); };
  const bg = p => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const section = async (name, run) => { if (!name.includes(process.env.ONLY || '')) return; try { await run(); } catch (e) { ok(false, `${name}: ${e.message.split('\n')[0]}`); } console.log(`done: ${name}`); };

  await section('header, breadcrumb and anchors', async () => {
    const p = await open();
    ok((await p.locator('.md-content h1').textContent()).replace('\u00b6', '').trim() === 'First Robot Program', 'H1');
    ok(!/draft/i.test(await p.locator('.md-content').innerText()), 'published lesson has no draft notice');
    const nav = p.getByRole('navigation', { name: 'Breadcrumb' });
    ok((await nav.locator('li').allInnerTexts()).join('|') === 'Home|Programming|Start Programming|First Robot Program', 'breadcrumb text');
    ok(await nav.locator('a').count() === 2 && await nav.locator('[aria-current=page] a').count() === 0, 'group and current page are not links');
    ok(!/Topics covered|Before you start|Recommended beginner path/.test(await p.locator('.md-content').innerText()), 'roadmap scaffolding is gone');
    await p.locator('.rlw-lesson-meta a').click(); await p.waitForURL(/roadmap\/#roadmap-p1$/); await p.waitForTimeout(400);
    const y = await p.locator('#roadmap-p1').evaluate(e => e.getBoundingClientRect().top);
    ok(y > 50 && y < 800, `roadmap node is visible below the header (${y})`);
    ok(await p.locator('dialog[open]').count() === 0, 'anchor does not open the preview dialog');
    await p.locator('#roadmap-p1 .rlw-node-link').click(); ok(await p.locator('dialog[open]').count() === 1, 'dialog still opens from the roadmap');
    ok(!/draft|under development/i.test(await p.locator('dialog[open]').innerText()), 'published lesson has no draft notice in its preview');
    await p.getByRole('link', { name: /Open article/ }).click(); await p.waitForURL(/topics\/p1\/$/);
    ok(await p.locator('.rlw-explorer').count() === 1, 'explorer builds after roadmap navigation');
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();
  });

  await section('appearance', async () => {
    const p = await open(); ok(await bg(p) === LIGHT, 'light by default');
    ok(await p.locator(TOGGLE).count() === 1, 'one simple toggle');
    for (const [name, colour] of [['Dark', DARK], ['Light', LIGHT]]) {
      await choose(p, name); ok(await bg(p) === colour, name); await p.reload(); ok(await bg(p) === colour, name + ' survives reload');
      await p.goto(ROADMAP); ok(await bg(p) === colour, name + ' survives navigation'); await p.goto(P1);
    }
    // keyboard: reach the control with Tab, see focus, switch with Enter
    await p.locator('.md-header a').first().focus(); let on = false;
    for (let i = 0; i < 6 && !on; i++) { await p.keyboard.press('Tab'); on = await p.evaluate(() => Boolean(document.activeElement.closest('[data-md-component=palette]'))); }
    ok(on, 'Tab reaches the toggle'); ok(await p.locator(TOGGLE).evaluate(e => getComputedStyle(e).outlineStyle !== 'none'), 'focus is visible');
    await p.keyboard.press('Enter'); ok(await bg(p) === DARK, 'Enter switches to dark'); await p.keyboard.press('Enter'); ok(await bg(p) === LIGHT, 'Enter switches back');
    // choices saved by the earlier preview and by the original site
    for (const [index, scheme, accent, colour, name] of [[0, 'default', 'blue', LIGHT, 'light'], [1, 'slate', 'light-blue', DARK, 'A'], [2, 'slate', 'graphite', DARK, 'B']]) {
      await p.evaluate(v => { for (const k of Object.keys(localStorage)) if (k.endsWith('__palette')) localStorage.setItem(k, JSON.stringify(v)); }, { index, color: { media: '', scheme, primary: scheme === 'slate' ? 'black' : 'white', accent } });
      await p.reload(); ok(await bg(p) === colour, `saved ${name} is kept`); await p.reload(); ok(await bg(p) === colour, `saved ${name} is kept on a second load`);
      if (colour === DARK) { await choose(p, 'Light'); await p.reload(); ok(await bg(p) === LIGHT, `can leave saved ${name}`); }
    }
    const t = await open({ hasTouch: true, viewport: { width: 390, height: 844 } }); await t.locator(TOGGLE).tap(); ok(await bg(t) === DARK, 'touch'); await t.context().close();
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();
  });

  await section('roadmap route', async () => {
    const core = ['p1', 'r1', 'p2', 'a1', 'a3', 'r2', 'r3', 'r4'];
    const moved = { foundations: ['P3', 'P5', 'P4', 'P6'], debug: ['D1', 'D2', 'D3'], driver: ['R5', 'R7'], auton: ['A2', 'R6', 'A4', 'A5', 'A6', 'A7'] };
    const headings = { foundations: 'programming-foundations-reference', debug: 'troubleshooting-diagnostics', driver: 'driver-control', auton: 'improve-autonomous' };
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 640 }]) {
      const p = await open({ viewport }, ROADMAP), at = ` at ${viewport.width}`;
      const ids = await p.locator('.rlw-node').evaluateAll(n => n.map(e => e.id)); ok(ids.length === 64 && new Set(ids).size === 64, '64 cards' + at);
      ok((await p.locator('.rlw-beginner .rlw-node').evaluateAll(n => n.map(e => e.id.slice(8)))).join() === core.join(), 'beginner path order' + at);
      ok((await p.locator('.rlw-step').allInnerTexts()).join() === '01,02,03,04,05,06,07,08', 'step numbers' + at);
      ok(await p.locator('.rlw-beginner .rlw-edges path').count() === 7, 'beginner lines' + at);
      for (const [name, nodes] of Object.entries(moved)) ok((await p.locator(`#${headings[name]} ~ .rlw-graph`).first().locator('.rlw-node').evaluateAll(n => n.map(e => e.dataset.id))).join() === nodes.join(), name + ' section' + at);
      if (viewport.width === 1280) { // lines in this section: A2 to A4, then A4 to A5, A6 and A7; Slew Rate is an independent option
        const auton = p.locator('#improve-autonomous ~ .rlw-graph').first(); ok(await auton.locator('.rlw-edges path').count() === 4, 'autonomous lines' + at);
        ok(await auton.evaluate(g => { const r = g.querySelector('[data-id=R6]').getBoundingClientRect(); return [...g.querySelectorAll('.rlw-edges path')].every(e => { const b = e.getBoundingClientRect(); return b.right < r.left || b.top > r.bottom + 1; }); }), 'no line touches Slew Rate' + at);
      }
      ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling' + at);
      for (const [id, label, title] of [['r1', 'Recommended step 2 of 8', 'Motors & Drivetrains'], ['p2', 'Recommended step 3 of 8', 'Variables & Values'], ['a1', 'Recommended step 4 of 8', 'First Autonomous'], ['a3', 'Recommended step 5 of 8', 'Inertial Sensor'], ['p3', 'Optional path', 'Conditionals'], ['d1', 'Optional path', 'Debugging Basics'], ['r6', 'Optional path', 'Slew Rate']]) {
        await p.locator(`#roadmap-${id} .rlw-node-link`).click(); const d = p.locator('dialog[open]');
        ok((await d.locator('.rlw-pv-label').innerText()).includes(label) && (await d.locator('h2').innerText()).startsWith(title), `${id} preview` + at);
        await d.getByRole('button', { name: 'Close' }).click();
      }
      ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();
    }
    const p = await open({}, ROADMAP + '#autonomous-extensions'); await p.waitForTimeout(300);
    const y = await p.locator('#improve-autonomous').evaluate(e => e.getBoundingClientRect().top); ok(y > 0 && y < 500, `renamed heading keeps its old link (${y})`);
    await p.goto(P1); await p.locator('.md-content').getByRole('link', { name: 'Motors & Drivetrains' }).click(); await p.waitForURL(/topics\/r1\/$/);
    ok(/^Motors & Drivetrains/.test(await p.locator('.md-content h1').innerText()), 'P1 leads to R1');
    // the outline pages carry the rest of the route: P1, R1, P2, A1
    for (const [id, name] of [['p2', 'Variables & Values'], ['a1', 'First Autonomous']]) {
      await p.locator('.md-content p', { hasText: 'Next on the beginner path:' }).getByRole('link').click(); await p.waitForURL(new RegExp(`topics/${id}/$`));
      ok((await p.locator('.md-content h1').innerText()).startsWith(name), `route continues to ${id}`);
    } await p.context().close();
  });

  await section('explorer', async () => {
    const p = await open(); const ex = p.locator('.rlw-explorer'); await ex.scrollIntoViewIfNeeded();
    const d = async k => ex.getAttribute('data-' + k); const angle = async () => parseFloat(await d('angle'));
    const btn = name => ex.getByRole('button', { name, exact: true });
    const phase = async (name, ms = 9000) => p.waitForFunction(n => { const e = document.querySelector('.rlw-explorer').dataset; return n === 'rest' ? e.running === 'false' : e.phase === n; }, name, { timeout: ms });
    const moves = async () => { const a = await angle(); await p.waitForTimeout(150); const b = await angle(); await p.waitForTimeout(150); return b > a && await angle() > b; };
    const line = () => ex.locator('.rlw-ex-line.is-active').innerText();
    const speed = ex.getByRole('combobox', { name: 'Speed in percent' });
    ok((await speed.locator('option').allTextContents()).join() === '10,20,30,40,50,60,70,80,90,100' && await speed.inputValue() === '20', 'speed choices and default');
    await btn('Step').click(); ok(await moves(), 'wheel turns on spin'); await p.waitForTimeout(1500); ok(await moves(), 'and keeps turning between steps');
    ok(await d('elapsed') === '0.00' && await d('phase') === 'spin' && /spin/.test(await line()), 'spin stays highlighted at zero program time');
    ok(/paused between steps.*still following the spin command/i.test(await ex.locator('.rlw-ex-paused').innerText()), 'boundary message');
    await btn('Pause').click(); let still = await angle(); await p.waitForTimeout(250); ok(await angle() === still, 'explicit pause freezes the wheel'); ok(/Simulation paused/.test(await ex.locator('.rlw-ex-paused').innerText()), 'pause message differs');
    await btn('Step').click(); ok(await d('phase') === 'wait' && await moves(), 'wait turns the wheel'); await btn('Step').click({ force: true }); ok(await d('phase') === 'wait', 'Step during a wait is ignored'); ok(await speed.isDisabled(), 'arguments are locked while the wait runs');
    await phase('rest'); ok(await d('elapsed') === '2.00', 'wait ends at its duration'); await p.waitForTimeout(700); ok(await moves() && await d('elapsed') === '2.00' && /wait/.test(await line()), 'wheel turns on after the wait, program time does not');
    await btn('Step').click(); still = await angle(); ok(/stop/.test(await line()), 'stop line'); await phase('complete'); ok(await angle() === still && await d('moving') === 'false' && /stop/.test(await line()), 'stop ends the motion');
    // the first button never moves its neighbours
    const boxes = () => ex.locator('.rlw-controls .rlw-btn').evaluateAll(e => JSON.stringify(e.map(x => { const r = x.getBoundingClientRect(), c = x.parentElement.getBoundingClientRect(); return [r.left - c.left, r.top - c.top, r.width].map(Math.round); })));
    const replay = await boxes(); await btn('Replay').click(); const pause = await boxes(); await btn('Pause').click(); const play = await boxes(); await btn('Slow').click(); ok(replay === pause && pause === play && play === await boxes(), `button positions: ${replay} ${pause} ${play}`);
    ok(new Set(JSON.parse(play).map(x => x[1])).size === 1, 'all four buttons share a row'); await btn('Slow').click();
    await btn('Reset').click(); ok(await d('phase') === 'ready' && await angle() === 0 && await speed.inputValue() === '20', 'reset');
    await btn('Step').click(); await p.waitForTimeout(100); await btn('Reset').click(); await p.waitForTimeout(150); ok(await angle() === 0, 'reset at a boundary stops the wheel');
    await ex.getByRole('combobox', { name: 'Direction' }).selectOption('reverse'); await speed.selectOption('100'); await ex.getByRole('combobox', { name: 'Wait time in seconds' }).selectOption('0.5');
    await btn('Slow').click(); await btn('Play').click(); await p.waitForTimeout(300); ok(await angle() < 0, 'reverse turns the other way'); await phase('complete');
    ok(await d('elapsed') === '0.50', 'full play in slow mode'); ok(/reverse at 100 percent/.test(await ex.locator('.rlw-tl-svg').getAttribute('aria-label')), 'timeline describes the edit');
    // hiding the tab freezes a run instead of letting it continue unseen
    await btn('Replay').click(); await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    still = await angle(); await p.waitForTimeout(200); ok(await angle() === still && await d('running') === 'false', 'hidden tab pauses');
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();

    for (const [width, zoom] of [[768, ''], [390, ''], [320, ''], [1280, 'html{font-size:250%!important}']]) {
      const q = await open({ viewport: { width, height: 800 } }); if (zoom) await q.addStyleTag({ content: zoom }); const e = q.locator('.rlw-explorer');
      const box = () => e.locator('.rlw-controls .rlw-btn').evaluateAll(x => JSON.stringify(x.map(y => { const r = y.getBoundingClientRect(), c = y.parentElement.getBoundingClientRect(); return [r.left - c.left, r.top - c.top, r.width].map(Math.round); })));
      await e.getByRole('combobox', { name: 'Wait time in seconds' }).selectOption('0.5'); const seen = [await box()];
      await e.getByRole('button', { name: 'Play', exact: true }).click(); seen.push(await box()); await q.waitForFunction(() => document.querySelector('.rlw-explorer').dataset.phase === 'complete'); seen.push(await box());
      ok(new Set(seen).size === 1, `${width}${zoom && ' large text'} buttons stay put: ${seen}`); await q.context().close();
    }

    const r = await open({ reducedMotion: 'reduce' }); const rx = r.locator('.rlw-explorer');
    await rx.getByRole('button', { name: 'Step', exact: true }).click(); await r.waitForTimeout(200);
    ok(/still following the spin command\.$/.test(await rx.locator('.rlw-ex-paused').innerText()), 'reduced motion: text says the command is active');
    await rx.getByRole('button', { name: 'Step', exact: true }).click(); await r.waitForTimeout(900);
    ok(/rotate\(0 /.test(await rx.locator('.rlw-wheel').getAttribute('transform')), 'reduced motion: wheel does not rotate');
    ok(/0\.5 s/.test(await rx.locator('.rlw-ex-read').innerText()), 'reduced motion: time still updates');
    await r.context().close();
  });

  await section('project views and diagrams', async () => {
    const p = await open(); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {}); const v = p.locator('[data-widget=code-views]');
    const code = () => v.locator('.rlw-view:visible code').last().evaluate(e => e.textContent), box = v.locator('.rlw-view-code code').last();
    ok(/^#pragma region/.test(await code()) && /motor Motor1 = motor\(PORT1, ratio18_1, false\);/.test(await code()), 'full project first');
    ok(await box.evaluate(e => e.scrollHeight > e.clientHeight + 500 && e.clientHeight < 480), 'bounded viewer');
    await box.focus(); await p.keyboard.press('End'); await p.waitForTimeout(400); ok(await box.evaluate(e => e.scrollTop > 500), 'keyboard scrolls the viewer');
    await v.locator('.rlw-view:visible .highlight').hover(); await v.locator('.rlw-view:visible .md-code__button, .rlw-view:visible .md-clipboard').first().click();
    const copied = await p.evaluate(() => navigator.clipboard.readText()).catch(() => null); ok(copied !== null && copied.trimEnd() === (await code()).trimEnd(), 'copy takes the whole project');
    await v.getByRole('button', { name: '2. Focus on main()' }).click(); ok(/^int main\(\) \{/.test(await code()) && !/spin/.test(await code()), 'focused main is unfilled');
    await v.getByRole('button', { name: 'Next' }).click(); ok(/code\n  Motor1\.spin\(forward, 20, percent\);\n  wait\(2, seconds\);\n  Motor1\.stop\(\);\n}/.test(await code()), 'filled main'); ok(await v.locator('.rlw-view:visible').count() === 1, 'one view at a time');
    await v.getByRole('button', { name: 'Previous' }).click(); await v.getByRole('button', { name: '1. Full generated project' }).click(); ok(/^#pragma/.test(await code()), 'back to the full project');
    await p.context().close();
    for (const [width, wide] of [[1280, true], [768, true], [600, false], [390, false], [320, false]]) {
      const q = await open({ viewport: { width, height: 800 } }); const g = async s => q.locator(s).boundingBox();
      const hw = await g('.rlw-map-hw'), dev = await g('.rlw-map-dev'), out = await g('.rlw-map-arrow-down'), last = await g('.rlw-map-code');
      ok(out.y >= dev.y + dev.height - 1 && last.y >= out.y + out.height - 1 && out.x >= dev.x - 1 && out.x + out.width <= dev.x + dev.width + 1, `${width}: arrow runs from Devices to code`);
      if (wide) ok(dev.x > hw.x + hw.width && last.x > hw.x + hw.width, `${width}: nothing leaves the hardware box downward`);
      const cut = await q.locator('.rlw-flow li').evaluateAll(e => e.filter(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).length); ok(!cut, `${width}: workflow text fits`);
      await q.context().close();
    }
  });

  await section('questions', async () => {
    const p = await open(); const sets = p.locator('[data-widget=question-set]');
    ok(await sets.count() === 4, 'four sets');
    const q = sets.nth(1), next = q.getByRole('button', { name: 'Next' }), prev = q.getByRole('button', { name: 'Previous' });
    await q.getByRole('button', { name: 'Check answer' }).click(); ok(/Choose an answer first/.test(await q.locator('.rlw-feedback:visible').innerText()), 'asks for a choice, no penalty');
    await q.getByLabel(/It stops/).check(); await q.getByRole('button', { name: 'Check answer' }).click();
    ok(/Not quite.*try again/s.test(await q.locator('.rlw-feedback:visible').innerText()), 'specific retry feedback');
    await q.getByLabel(/It keeps spinning/).check(); await q.getByRole('button', { name: 'Check answer' }).click(); ok(/^Correct/.test(await q.locator('.rlw-feedback:visible').innerText()), 'correct feedback');
    ok(await prev.getAttribute('aria-disabled') === 'true', 'Previous is off at the start');
    await next.click(); ok(/Question 2 of 2/.test(await q.locator('.rlw-pager-pos').innerText()), 'position'); ok(await q.locator('.rlw-q:visible').count() === 1, 'one question at a time');
    await prev.click(); ok(await q.getByLabel(/It keeps spinning/).isChecked() && /^Correct/.test(await q.locator('.rlw-feedback:visible').innerText()), 'state kept while navigating');
    const review = sets.nth(3); let seen = 1;
    while (await review.getByRole('button', { name: 'Next' }).getAttribute('aria-disabled') === 'false') { await review.getByRole('button', { name: 'Next' }).click(); seen++; }
    ok(seen === 4, 'review questions can be skipped through'); await p.context().close();
  });

  await section('coding practice', async () => {
    const p = await open(); const w = p.locator('#command-reference');
    const ed = () => w.locator('textarea:visible'), fb = () => w.locator('.rlw-stage:visible > .rlw-feedback').innerText();
    const check = () => w.getByRole('button', { name: 'Check code' }).click();
    // order on screen: reference, goal, editor, with nothing else between the goal (and its timeline) and the editor label
    const order = async () => { const box = s => w.locator(s).boundingBox(), r = await box('.rlw-ref'), g = await box('.rlw-goal:visible'), l = await box('.rlw-pr-label:visible'), e = await box('.rlw-ed:visible'); return { ok: r.y + r.height <= g.y && g.y + g.height <= l.y && l.y + l.height <= e.y + 1, gap: l.y - g.y - g.height }; };
    ok(/Command reference . Examples/.test(await w.locator('.rlw-ref').innerText()), 'reference label');
    ok(/forward, 20/.test(await ed().inputValue()), 'stage 1 starts from the working program'); await check(); ok(/direction/.test(await fb()), 'stage 1 names the first difference');
    await ed().fill('Motor1.spin(reverse, 30, percent);\nwait(1, seconds);\nMotor1.stop();'); await check(); ok(/matches the goal/.test(await fb()), 'stage 1 answer');
    const places = [await order()];
    await w.getByRole('button', { name: '2. Write your own' }).click(); places.push(await order());
    await ed().fill('Motor1.spin(forward, 40, percent)\nwait(3, seconds);\nMotor1.stop();'); await check(); ok(/stop the program from compiling/.test(await fb()), 'stage 2 syntax feedback');
    await ed().fill('// mine\nMotor1.spin( forward , 40 , percent ) ;\n\nwait(3,seconds); Motor1.stop();'); await check(); ok(/complete program/.test(await fb()), 'stage 2 answer with other formatting');
    await w.getByRole('button', { name: 'Next' }).click(); places.push(await order()); ok(await w.locator('.rlw-strip').isVisible(), 'stage 3 timeline');
    const parts = await w.locator('.rlw-strip-bar span').evaluateAll(e => e.map(x => x.getBoundingClientRect().width)); ok(Math.abs(parts[2] / parts[0] - 2) < .05 && Math.abs(parts[1] / parts[0] - 1) < .05, 'strip is 1:1:2');
    await w.getByRole('button', { name: 'Hint' }).click(); ok(/Hint 1/.test(await fb()), 'hint');
    await w.locator('.rlw-stage:visible summary').click(); await ed().fill(await w.locator('.rlw-stage:visible .rlw-example code').innerText()); await check(); ok(/matches the goal/.test(await fb()), 'stage 3 example passes');
    ok(places.every(x => x.ok) && places[0].gap < 40 && places[1].gap < 40 && places[2].gap < 140, 'reference, then goal, then editor: ' + JSON.stringify(places));
    ok(/Spin forward at 30 percent/.test(await ed().evaluate(e => e.getAttribute('aria-describedby').split(' ').map(i => document.getElementById(i).textContent).join(' '))), 'goal describes its editor');
    await w.getByRole('button', { name: '1. Modify a program' }).click(); ok(/reverse, 30/.test(await ed().inputValue()), 'stage text kept');
    await ed().fill('<img src=x onerror=alert(1)>'); await check(); ok(await w.locator('img').count() === 0, 'student text is never markup');
    const dbg = p.locator('.rlw-practice').first(); await dbg.getByRole('button', { name: 'Check code' }).click(); ok(/semicolon/.test(await dbg.locator('.rlw-feedback').innerText()), 'debug exercise');
    // a clue first, stronger help on request, and no answer inside either
    await w.getByRole('button', { name: '2. Write your own' }).click(); await ed().fill('Motor1.spin(forward, 40, percent);\nMotor1.stop();\nwait(3, seconds);'); await check();
    const more = w.locator('.rlw-stage:visible .rlw-more'); ok(!/pause the instructions/.test(await fb()) && /\?/.test(await fb()), 'clue only'); await more.locator('summary').click(); ok(/pause the instructions/.test(await fb()), 'more help on request');
    ok(!/wait\(3|Motor1\.(spin|stop)\(/.test(await fb()), 'no replacement line');
    await ed().press('End'); await ed().pressSequentially(' '); ok(await w.locator('.rlw-pr-old:visible').count() === 1 && await w.locator('.rlw-ed-line.is-issue:visible').count() === 0, 'an edit marks the old result');
    await ed().fill('Motor1.spin(forward, 40, percent);\nwait(3, seconds);\nMotor1.stop(brake);'); await check();
    ok(/can.t check this line/.test(await fb()) && /only checks stop\(\) with nothing between the parentheses\. You.ll learn about stopping modes in Motors & Drivetrains/.test(await fb()) && !/Not yet|compiling:/.test(await fb()) && await w.locator('.rlw-stage:visible > .rlw-feedback').getAttribute('data-kind') === 'info', 'a stopping mode is unsupported, not wrong');
    await ed().fill('Motor1.spin(forward, 40, percent);\nwait(1, seconds);\nwait(2, seconds);\nMotor1.stop();'); await check(); ok(/complete program/.test(await fb()) && /same motion/.test(await fb()), 'equivalent program passes');
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();
  });

  await section('terms, glossary and code blocks', async () => {
    const p = await open(); const t = p.locator('button.rlw-term').first(), pop = p.locator('.rlw-pop');
    await t.focus(); await p.keyboard.press('Enter'); ok(await pop.isVisible(), 'popup opens from the keyboard'); await p.keyboard.press('Escape'); ok(await pop.isHidden(), 'Escape closes');
    await p.mouse.move(0, 0); await t.hover(); await p.waitForTimeout(300); ok(await pop.isVisible(), 'popup opens on hover');
    await pop.hover(); await p.waitForTimeout(500); ok(await pop.isVisible(), 'pointer can rest on the popup'); await p.mouse.move(0, 0); await p.waitForTimeout(500); ok(await pop.isHidden(), 'closes after leaving');
    const g = p.locator('.rlw-glossary'); await g.locator('summary').click();
    ok(new Set(await g.locator('dt').evaluateAll(e => e.map(x => Math.round(x.getBoundingClientRect().left)))).size === 1, 'glossary is one column');
    const code = await p.locator('.md-content pre code').allTextContents(); ok(code.some(c => c.trim() === 'int main() {\n  // Initializing Robot Configuration. DO NOT REMOVE!\n  vexcodeInit();\n  // Begin project code\n  Motor1.spin(forward, 20, percent);\n  wait(2, seconds);\n  Motor1.stop();\n}'), 'main example is exact');
    await p.context().close();
  });

  await section('term reminders on focus, tap and dismissal', async () => {
    for (const name of PALETTES) {
      const p = await open(); await choose(p, name); const terms = p.locator('button.rlw-term'), pop = p.locator('.rlw-pop'); ok(await terms.count() === 9, 'every marked term is a control: ' + await terms.count());
      await p.mouse.move(0, 0); const looks = await terms.evaluateAll(e => [...new Set(e.map(x => { const c = getComputedStyle(x); return [c.textDecorationStyle, c.textDecorationLine, c.color].join(); }))]); ok(looks.length === 1 && /^dotted,underline/.test(looks[0]), name + ' one look: ' + looks);
      await terms.nth(0).focus(); await p.keyboard.press('Shift+Tab'); ok(await pop.count() === 0 || await pop.isHidden(), 'closes when focus leaves'); await p.keyboard.press('Tab');
      ok(await pop.isVisible() && await terms.nth(0).getAttribute('aria-describedby') === 'rlw-pop' && await terms.nth(0).evaluate(e => getComputedStyle(e).outlineStyle !== 'none'), name + ' Tab shows the meaning and the focus ring');
      await p.keyboard.press('Escape'); ok(await pop.isHidden() && await terms.nth(0).evaluate(e => e === document.activeElement), 'Escape closes and keeps focus'); await p.context().close();
    }
    const t = await open({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 640 } }), b = t.locator('button.rlw-term').first(), pop = t.locator('.rlw-pop'); await b.tap(); ok(await pop.isVisible(), 'tap opens');
    const r = await pop.boundingBox(); ok(r.x >= 0 && r.x + r.width <= 320, 'fits a narrow screen'); await b.tap(); ok(await pop.isHidden(), 'second tap closes'); await b.tap(); await t.touchscreen.tap(5, 300); ok(await pop.isHidden(), 'tap elsewhere closes'); await t.context().close();
  });

  await section('line numbers', async () => {
    const p = await open(); await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    // numbers are drawn, never text; every shown program has them
    const shown = await p.evaluate(() => [...document.querySelectorAll('.md-content pre > code')].filter(c => !c.closest('.rlw-map')).map(c => {
      const rows = [...c.querySelectorAll('span[id^=__span-], .rlw-code-line')];
      const num = r => getComputedStyle(r.querySelector('.hll') || r, '::before').content; return { rows: rows.length, lines: c.textContent.replace(/\n$/, '').split('\n').length, numbered: rows.every(r => /counter/.test(num(r))) };
    }));
    ok(shown.length >= 10 && shown.every(x => x.rows === x.lines && x.numbered), 'one number for every source line: ' + shown.length + JSON.stringify(shown.filter(x => x.rows !== x.lines || !x.numbered)));
    ok(await p.locator('.rlw-ref td code').first().evaluate(e => getComputedStyle(e, '::before').content === 'none'), 'lookup cells have no numbers'); ok(await p.locator('.rlw-ex-num').count() === 3, 'explorer lines');
    const v = p.locator('[data-widget=code-views]'); await v.locator('.rlw-steps .rlw-btn').nth(2).click(); const view = v.locator('.rlw-view:visible');
    ok((await view.locator('.hll').evaluateAll(e => e.map(x => x.textContent.trim()))).join('|') === 'Motor1.spin(forward, 20, percent);|wait(2, seconds);|Motor1.stop();', 'only the added lines are highlighted'); ok(/Added instructions: lines 84 to 86/.test(await view.innerText()), 'visible label');
    await view.locator('.highlight').hover(); await view.locator('.md-code__button, .md-clipboard').first().click(); const text = await view.locator('pre code').evaluate(e => e.textContent);
    ok((await p.evaluate(() => navigator.clipboard.readText())).trimEnd() === text.trimEnd() && !/8\d|\+|Added/.test(text), 'copy button takes only code');
    await view.locator('pre code').evaluate(e => { const s = getSelection(); s.removeAllRanges(); const r = document.createRange(); r.selectNodeContents(e); s.addRange(r); }); await p.keyboard.press('Control+C');
    ok((await p.evaluate(() => navigator.clipboard.readText())).replace(/\n+/g, '\n').trim() === text.trim(), 'selecting and copying takes only code');
    const aria = await view.locator('pre').ariaSnapshot(); ok(!/8[0-7]/.test(aria), 'numbers are not announced: ' + aria);
    await p.context().close();

    // editor: each number sits beside the first row of its own source line, however the text wraps
    const long = '// ' + 'a long comment that has to wrap on every screen '.repeat(4);
    const aligned = q => q.locator('#command-reference textarea:visible').evaluate(ta => {
      const rows = [...ta.parentElement.querySelectorAll('.rlw-ed-line')], cs = getComputedStyle(ta), lines = ta.value.split('\n'); let top = 0;
      // ask a second textarea how tall the first k lines are
      const probe = ta.cloneNode(); probe.removeAttribute('id'); probe.rows = 1; probe.style.cssText = `position:absolute;visibility:hidden;height:0;width:${ta.getBoundingClientRect().width}px`; ta.parentElement.parentElement.append(probe);
      const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), bad = [];
      rows.forEach((r, k) => { if (Math.abs(r.offsetTop - rows[0].offsetTop - top) > 2) bad.push([k + 1, r.offsetTop - rows[0].offsetTop, top]); probe.value = lines.slice(0, k + 1).join('\n'); top = probe.scrollHeight - pad; }); probe.remove();
      return { ok: rows.length === lines.length && !bad.length && ta.scrollTop === 0 && ta.scrollHeight <= ta.clientHeight + 1, bad: bad.slice(0, 3), n: rows.length, h: [ta.scrollHeight, ta.clientHeight] };
    });
    for (const [width, css] of [[1280, ''], [390, ''], [320, ''], [1280, 'html{font-size:250%!important}'], [390, '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}']]) {
      const q = await open({ viewport: { width, height: 800 } }), at = `${width} ${css.slice(0, 14)}`; await q.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {}); if (css) await q.addStyleTag({ content: css }); const w = q.locator('#command-reference'), ta = w.locator('textarea:visible');
      await ta.fill(''); await q.evaluate(s => navigator.clipboard.writeText(s), `${long}\r\n\r\nMotor1.spin(forward, 40, percent);\r\n\t// indented ${long}\r\nwait(3, seconds)\r\n${'\r\n'.repeat(30)}Motor1.stop();`); await ta.focus(); await q.keyboard.press('Control+V');
      let a = await aligned(q); ok(a.ok && a.n === 36, `${at} after paste: ${JSON.stringify(a)}`);
      await w.getByRole('button', { name: 'Check code' }).click(); ok(/Line 5:/.test(await w.locator('.rlw-stage:visible > .rlw-feedback').innerText()) && await w.locator('.rlw-ed-line:visible').nth(4).evaluate(e => e.classList.contains('is-issue')), `${at} diagnostic matches its line`);
      ok(!/^\s*\d/m.test(await ta.inputValue()), 'numbers never enter the text');
      await q.setViewportSize({ width: width === 1280 ? 700 : 568, height: 700 }); a = await aligned(q); ok(a.ok, `${at} after resizing: ${JSON.stringify(a)}`);
      // typing at the end of a tall program keeps the caret in view, and numbers scroll with the text
      await ta.focus(); await q.keyboard.press('Control+End'); await q.keyboard.press('Enter'); await q.keyboard.type('// end'); a = await aligned(q); ok(a.ok && a.n === 37, `${at} after typing: ${JSON.stringify(a)}`);
      ok(await w.locator('.rlw-ed:visible').evaluate(e => { const r = e.querySelector('.rlw-ed-line:last-child').getBoundingClientRect(), b = e.getBoundingClientRect(); return tol = r.height * .3; return r.top >= b.top - 1 && r.bottom <= b.bottom + tol && r.bottom <= innerHeight + tol; }), `${at} caret line is visible`);
      await w.getByRole('button', { name: 'Reset' }).click(); ok((await aligned(q)).n === 3, 'reset renumbers'); await q.context().close();
    }
  });

  await section('run my code', async () => {
    const p = await open(); const w = p.locator('#command-reference'); await w.getByRole('button', { name: '3. Optional challenge' }).click(); ok(await p.getByRole('button', { name: 'Run my code' }).count() === 1, 'only the challenge can run');
    const run = w.locator('.rlw-run'), ta = w.locator('textarea:visible'), status = () => run.locator('.rlw-feedback').innerText(), go = () => run.getByRole('button', { name: 'Run my code' }).click();
    const read = async () => (await run.locator('.rlw-ex-read').innerText()).replace(/\s+/g, ' '), d = k => run.getAttribute('data-' + k), at = t => p.waitForFunction(x => Number(document.querySelector('.rlw-run').dataset.elapsed) >= x, t), done = () => p.waitForFunction(() => document.querySelector('.rlw-run').dataset.running === 'false');
    const angle = async () => Number(await d('angle')), line = () => w.locator('.rlw-ed-line.is-run').evaluateAll(e => e.map(x => [...x.parentElement.children].indexOf(x) + 1).join());
    await go(); ok(/Nothing was played/.test(await status()) && !await run.locator('.rlw-run-view').isVisible(), 'an empty editor plays nothing');
    // the goal, including its stopped second
    await ta.fill('Motor1.spin(forward, 30, percent);\nwait(1, seconds);\nMotor1.stop();\n\nwait(1, seconds);\n\nMotor1.spin(reverse, 20, percent);\nwait(2, seconds);\nMotor1.stop();'); await go();
    await at(.3); ok(/forward.*30%/.test(await read()) && await line() === '2', 'forward: ' + await read()); await at(1.15); const a = await angle(); ok(/stopped.*0%/.test(await read()) && await line() === '5' && /stays stopped because of line 3/.test(await status()), 'stopped wait'); await p.waitForTimeout(300); ok(await angle() === a, 'wheel is still while stopped');
    await at(2.3); ok(/reverse.*20%/.test(await read()) && await angle() < a && await line() === '8', 'reverse'); await done(); ok(await d('elapsed') === '4.00' && /last command was stop \(line 9\)/.test(await status()) && await line() === '', 'finishes stopped');
    ok(await w.locator('.rlw-stage:visible > .rlw-feedback').innerText() === '', 'running does not check');
    // a wrong but supported attempt plays as written; the last request is told apart from the end of playback
    await ta.fill('Motor1.spin(reverse, 70, percent);\nwait(0.5, seconds);'); ok(/Your code changed/.test(await status()) && !await run.locator('.rlw-run-view').isVisible(), 'an edit clears the old run'); await go(); await at(.2); ok(/reverse.*70%/.test(await read()), 'changed speed'); await done();
    ok(/Playback finished/.test(await status()) && /last command is still spin in reverse at 70%/.test(await status()) && /reverse.*70%/.test(await read()), 'last request is still active'); const end = await angle(); await p.waitForTimeout(250); ok(await angle() === end, 'animation has ended');
    ok(/0 s to 0\.5 s: spin in reverse at 70%/.test(await run.locator('ol').innerText()), 'the same information in words');
    await w.getByRole('button', { name: 'Check code' }).click(); ok(/does not match the goal/.test(await w.locator('.rlw-stage:visible > .rlw-feedback').innerText()) && /Playback finished/.test(await status()), 'checking leaves the run alone');
    // unsupported and malformed input clears the old result and says why
    for (const [src, why] of [['Motor1.spin(forward, 30, percent);\nwait(1, seconds);\nMotor1.stop(hold);', /only checks stop\(\)/], ['Motor1.spin(forward, 30, percent)\nwait(1, seconds);', /Line 1: this statement is missing/], ['wait(99, seconds);', /up to 60 seconds/]]) {
      await ta.fill('Motor1.spin(forward, 30, percent);\nwait(1, seconds);'); await go(); await ta.fill(src); await go(); ok(/Nothing was played/.test(await status()) && why.test(await status()) && !await run.locator('.rlw-run-view').isVisible() && await d('running') === 'false', 'not played: ' + src.split('\n').pop());
    }
    // stops on request, on an edit, on reset and on a stage change
    const start = async () => { await ta.fill('Motor1.spin(forward, 50, percent);\nwait(5, seconds);'); await go(); await at(.1); };
    await start(); await run.getByRole('button', { name: 'Stop playback' }).click(); const held = await angle(); await p.waitForTimeout(200); ok(await angle() === held && /You stopped the playback/.test(await status()), 'stop button');
    await start(); await ta.press('End'); await ta.pressSequentially(' '); ok(await d('running') === 'false', 'edit stops'); await start(); await w.getByRole('button', { name: 'Reset' }).click(); ok(await d('running') === 'false' && await status() === '', 'reset stops and clears');
    await start(); await w.getByRole('button', { name: 'Previous' }).click(); ok(await d('running') === 'false', 'stage change stops'); await w.getByRole('button', { name: 'Next' }).click(); ok(await status() === '' && /wait\(5/.test(await ta.inputValue()), 'and keeps the code');
    ok(!p.errors.length, 'console: ' + p.errors);
    // leaving and coming back
    await start(); await p.goto(ROADMAP); await p.goBack(); await p.waitForLoadState('load'); await p.waitForTimeout(300); ok(await p.locator('.rlw-explorer').count() === 1 && await p.locator('.rlw-ed').count() === 4, 'widgets are built once after going back'); ok(await p.locator('.rlw-ed').evaluateAll(e => e.every(x => x.querySelectorAll('.rlw-ed-line').length === x.querySelector('textarea').value.split('\n').length)), 'numbers match the text after going back'); await p.context().close();
    const r = await open({ reducedMotion: 'reduce' }); const rw = r.locator('#command-reference'); await rw.getByRole('button', { name: '3. Optional challenge' }).click(); await rw.locator('textarea:visible').fill('Motor1.spin(forward, 50, percent);\nwait(1, seconds);\nMotor1.stop();'); await rw.getByRole('button', { name: 'Run my code' }).focus(); await r.keyboard.press('Enter'); await r.waitForTimeout(700);
    ok(/rotate\(0 /.test(await rw.locator('.rlw-wheel').getAttribute('transform')) && /0\.5 s/.test(await rw.locator('.rlw-ex-read').innerText()) && /forward[\s\S]*50%/.test(await rw.locator('.rlw-ex-read').innerText()), 'reduced motion: no turning, text still updates'); await r.context().close();
  });

  await section('without JavaScript', async () => {
    const p = await open({ javaScriptEnabled: false });
    ok(await p.locator('.rlw-q:visible').count() === await p.locator('.rlw-q').count(), 'every question is readable');
    ok(await p.locator('.rlw-stage:visible').count() === 4, 'every exercise is readable'); ok(await p.locator('.rlw-q-answer summary:visible').count() >= 8, 'answers can be opened');
    ok(await p.locator('.rlw-glossary summary').isVisible(), 'glossary');
    ok(await p.locator('.rlw-view:visible').count() === 3, 'all three project views'); await p.locator('.rlw-view-code summary').click(); ok(await p.locator('.rlw-view-code pre').isVisible(), 'full project opens');
    await p.goto(ROADMAP + '#roadmap-p1'); ok(await p.locator('#roadmap-p1').evaluate(e => { const y = e.getBoundingClientRect().top; return y >= 0 && y < 850; }), 'roadmap anchor'); await p.context().close();
  });

  await section('reflow, spacing and target size', async () => {
    const SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}';
    const over = p => p.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      return [...document.querySelectorAll('.md-content *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && !e.closest('pre,.md-clipboard,.md-code__nav,.headerlink,.md-typeset__scrollwrap,[aria-hidden=true]'); }).slice(0, 4).map(e => e.tagName + '.' + (e.className.baseVal ?? e.className));
    });
    for (const [width, height] of [[1280, 900], [768, 1024], [390, 844], [320, 640], [568, 320]]) {
      for (const mode of ['', 'spacing', 'text200']) {
        const p = await open({ viewport: { width, height }, hasTouch: width < 700 });
        if (mode === 'spacing') await p.addStyleTag({ content: SPACING });
        if (mode === 'text200') { if (width < 700) { await p.context().close(); continue; } await p.addStyleTag({ content: 'html{font-size:250%!important}' }); }
        await p.evaluate(() => document.querySelectorAll('.md-content details').forEach(d => { d.open = true; }));
        await p.locator('#command-reference .rlw-steps .rlw-btn').nth(2).click(); await p.waitForTimeout(100);
        const o = await over(p); ok(!o.length, `${width} ${mode} overflow: ${o}`);
        if (!mode) {
          const small = await p.locator('.md-content :is(.rlw-btn,.rlw-q-option,summary):visible').evaluateAll(e => e.filter(x => x.getBoundingClientRect().height < 43.5).map(x => x.textContent.slice(0, 20)));
          ok(!small.length, `${width} small targets: ${small}`);
        }
        if (width === 390 && !mode) { const a = await p.locator('.rlw-explorer .rlw-ex-stage').boundingBox(), b = await p.locator('.rlw-explorer .rlw-controls').boundingBox(), c = await p.locator('.rlw-ex-code').boundingBox(); ok(b.y + b.height - c.y < 700, 'code, wheel and controls share a phone screen: ' + (b.y + b.height - c.y) + ' ' + a.height); }
        await p.context().close();
      }
    }
  });

  await section('keyboard focus is visible and not covered', async () => {
    const p = await open({ viewport: { width: 1280, height: 700 } }); const bad = []; let n = 0;
    for (let i = 0; i < 140; i++) {
      await p.keyboard.press('Tab');
      const r = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || !e.closest('.md-content')) return null; const b = e.getBoundingClientRect(), c = getComputedStyle(e), head = document.querySelector('.md-header').getBoundingClientRect().bottom; return { t: e.textContent.trim().slice(0, 25) || e.className, seen: b.bottom > head && b.top < innerHeight, ring: c.outlineStyle !== 'none' || c.boxShadow !== 'none' }; });
      if (r) { n++; if (!r.seen || !r.ring) bad.push(r); }
    }
    ok(n > 40 && !bad.length, `${n} stops; problems: ${JSON.stringify(bad.slice(0, 5))}`); await p.context().close();
  });

  if (AXE) await section('axe-core', async () => {
    const scan = async (p, where) => {
      await p.waitForTimeout(400); // let the theme's fades finish
      const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] })).violations.map(x => `${x.id} x${x.nodes.length}: ${x.nodes[0].target} ${(x.nodes[0].any[0] || {}).message || ''}`));
      ok(!v.length, `axe ${where}: ${v.join(' || ')}`);
    };
    for (const name of PALETTES) {
      const p = await open(); await choose(p, name); await p.evaluate(AXE);
      await scan(p, name + ' P1 initial');
      await p.evaluate(() => document.querySelectorAll('.md-content details').forEach(d => { d.open = true; }));
      const sets = p.locator('[data-widget=question-set]');
      await sets.nth(0).getByRole('radio').first().check(); await sets.nth(0).getByRole('button', { name: 'Check answer' }).click();
      await sets.nth(1).getByLabel(/It stops/).check(); await sets.nth(1).getByRole('button', { name: 'Check answer' }).click();
      const pr = p.locator('.rlw-practice'); await pr.nth(0).getByRole('button', { name: 'Check code' }).click(); await pr.nth(1).getByRole('button', { name: 'Check code' }).click();
      await p.locator('.rlw-explorer').getByRole('button', { name: 'Step', exact: true }).click(); await p.waitForTimeout(1100);
      await p.locator('button.rlw-term').first().click(); await scan(p, name + ' P1 with feedback, popup and open details');
      await p.locator('#command-reference').getByRole('button', { name: 'Next' }).click(); await p.locator('[data-widget=code-views]').getByRole('button', { name: 'Next' }).click(); await scan(p, name + ' P1 later stage and view');
      const cp = p.locator('#command-reference'); await cp.getByRole('button', { name: 'Next' }).click(); await p.locator('[data-widget=code-views]').getByRole('button', { name: 'Next' }).click(); await cp.locator('textarea:visible').fill('Motor1.spin(forward, 50, percent);\nwait(9, seconds);'); await cp.getByRole('button', { name: 'Check code' }).click(); await cp.locator('.rlw-more:visible summary').click(); await cp.getByRole('button', { name: 'Run my code' }).click(); await scan(p, name + ' P1 challenge running, added lines');
      for (const [url, act] of [[ROADMAP], [ROADMAP, q => q.locator('#roadmap-p1 .rlw-node-link').click()], [BASE + 'programming/topics/p2/'], [BASE + 'reference/math/'], [BASE]]) {
        await p.goto(url); if (act) await act(p); await p.evaluate(AXE); await scan(p, `${name} ${url.slice(BASE.length) || 'home'}${act ? ' dialog' : ''}`);
      }
      await p.context().close();
    }
  });

  await browser.close(); console.log(`${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})();
