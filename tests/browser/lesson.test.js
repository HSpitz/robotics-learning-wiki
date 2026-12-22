/* Browser checks for the P1 lesson, appearance menu and roadmap anchors. Not run by CI (needs Playwright and a browser).
     zensical build --clean, serve the site, then:
     BASE=http://localhost:8765/robotics-learning-wiki/ node tests/browser/lesson.test.js
   BASE can also be a deployed preview. AXE=/path/to/axe.min.js adds axe-core scans in every palette.
   ONLY=explorer runs the sections whose name contains that text, so sections can run in parallel. */
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8765/robotics-learning-wiki/';
const AXE = process.env.AXE && fs.readFileSync(process.env.AXE, 'utf8');
const P1 = BASE + 'programming/topics/p1/', ROADMAP = BASE + 'programming/roadmap/';
const PALETTES = ['Light', 'Dark: Refined original (A)', 'Dark: Graphite (B)'];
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
  const choose = async (p, name) => { await p.locator('.rlw-theme-button').click(); await p.getByRole('menuitemradio', { name, exact: true }).click(); };
  const bg = p => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const section = async (name, run) => { if (!name.includes(process.env.ONLY || '')) return; try { await run(); } catch (e) { ok(false, `${name}: ${e.message.split('\n')[0]}`); } console.log(`done: ${name}`); };

  await section('header, breadcrumb and anchors', async () => {
    const p = await open();
    ok((await p.locator('.md-content h1').textContent()).replace('\u00b6', '').trim() === 'First Robot Program', 'H1');
    const nav = p.getByRole('navigation', { name: 'Breadcrumb' });
    ok((await nav.locator('li').allInnerTexts()).join('|') === 'Home|Programming|Start Programming|First Robot Program', 'breadcrumb text');
    ok(await nav.locator('a').count() === 2 && await nav.locator('[aria-current=page] a').count() === 0, 'group and current page are not links');
    ok(!/Topics covered|Before you start|Recommended beginner path/.test(await p.locator('.md-content').innerText()), 'roadmap scaffolding is gone');
    await p.locator('.rlw-lesson-meta a').click(); await p.waitForURL(/roadmap\/#roadmap-p1$/); await p.waitForTimeout(400);
    const y = await p.locator('#roadmap-p1').evaluate(e => e.getBoundingClientRect().top);
    ok(y > 50 && y < 800, `roadmap node is visible below the header (${y})`);
    ok(await p.locator('dialog[open]').count() === 0, 'anchor does not open the preview dialog');
    await p.locator('#roadmap-p1 .rlw-node-link').click(); ok(await p.locator('dialog[open]').count() === 1, 'dialog still opens from the roadmap');
    await p.getByRole('link', { name: /Open article/ }).click(); await p.waitForURL(/topics\/p1\/$/);
    ok(await p.locator('.rlw-explorer').count() === 1, 'explorer builds after roadmap navigation');
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();
  });

  await section('appearance menu', async () => {
    const p = await open(); const seen = [];
    for (const name of PALETTES) {
      await choose(p, name); await p.waitForTimeout(50); seen.push(await bg(p));
      await p.reload(); ok(await bg(p) === seen.at(-1), name + ' survives reload');
      await p.goto(ROADMAP); ok(await bg(p) === seen.at(-1), name + ' survives navigation'); await p.goto(P1);
    }
    ok(new Set(seen).size === 3 && seen[1] === 'rgb(11, 12, 15)' && seen[2] === 'rgb(24, 24, 24)', 'palettes: ' + seen);
    await p.locator('.rlw-theme-button').focus(); await p.keyboard.press('Enter');
    ok(await p.evaluate(() => document.activeElement.getAttribute('aria-checked')) === 'true', 'menu opens on the current choice');
    await p.keyboard.press('Home'); await p.keyboard.press('Enter'); ok(await bg(p) === 'rgb(255, 255, 255)', 'keyboard selects light');
    await p.keyboard.press('Enter'); await p.keyboard.press('Escape');
    ok(await p.locator('.rlw-theme-menu').isHidden() && await p.evaluate(() => document.activeElement.className.includes('rlw-theme-button')), 'Escape closes and returns focus');
    // a choice saved by the earlier two-palette site
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.endsWith('__palette')) localStorage.setItem(k, JSON.stringify({ index: 1, color: { media: '', scheme: 'slate', primary: 'black', accent: 'light-blue' } })); });
    await p.reload(); ok(await bg(p) === 'rgb(11, 12, 15)', 'legacy dark maps to A');
    ok(/\(A\)/.test(await p.locator('.rlw-theme-button').getAttribute('aria-label')), 'button names the active palette');
    await p.context().close();
  });

  await section('explorer', async () => {
    const p = await open(); const ex = p.locator('.rlw-explorer'); await ex.scrollIntoViewIfNeeded();
    const d = async k => ex.getAttribute('data-' + k); const angle = async () => parseFloat(await d('angle'));
    const btn = name => ex.getByRole('button', { name, exact: true });
    const rest = () => p.waitForFunction(() => document.querySelector('.rlw-explorer').dataset.running === 'false', null, { timeout: 9000 });
    const moves = async () => { const a = await angle(); await p.waitForTimeout(150); const b = await angle(); await p.waitForTimeout(150); return b > a && await angle() > b; };
    await btn('Step').click(); ok(await moves(), 'spin step animates'); ok(await d('elapsed') === '0.00', 'spin uses no program time');
    await btn('Step').click({ force: true }); ok(await d('phase') === 'spin', 'a second Step click during a step is ignored');
    ok(await ex.locator('select').first().isDisabled(), 'arguments are locked while running');
    await rest(); ok(/paused.*last command is still active/i.test(await ex.locator('.rlw-ex-paused').innerText()), 'pause is distinguished from the motor command');
    ok(/forward/.test(await ex.locator('.rlw-ex-read').innerText()), 'command still shown as active');
    const still = await angle(); await p.waitForTimeout(200); ok(await angle() === still, 'paused simulation is frozen');
    await btn('Step').click(); ok(await moves(), 'wait step animates'); ok(await d('phase') === 'wait', 'wait phase');
    await rest(); ok(await d('elapsed') === '2.00' && await d('phase') === 'wait', 'wait ends at the statement boundary');
    await btn('Step').click(); ok(await d('phase') === 'stop', 'stop phase'); await rest(); ok(await d('phase') === 'complete', 'completes');
    await btn('Replay').click(); await p.waitForTimeout(700); await btn('Pause').click(); ok(await d('running') === 'false', 'pause');
    await btn('Reset').click(); ok(await d('phase') === 'ready' && await angle() === 0, 'reset');
    await ex.getByRole('combobox', { name: 'Direction' }).selectOption('reverse'); await ex.getByLabel('Speed in percent').selectOption('40'); await ex.getByLabel('Wait time in seconds').selectOption('0.5');
    await btn('Slow').click(); await btn('Play').click(); await p.waitForTimeout(300); ok(await angle() < 0, 'reverse turns the other way'); await rest();
    ok(await d('phase') === 'complete' && await d('elapsed') === '0.50', 'full play in slow mode');
    ok(/reverse at 40 percent/.test(await ex.locator('.rlw-tl-svg').getAttribute('aria-label')), 'timeline describes the edit');
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();

    const r = await open({ reducedMotion: 'reduce' }); const rx = r.locator('.rlw-explorer');
    await rx.getByRole('button', { name: 'Step', exact: true }).click(); await r.waitForTimeout(1200);
    await rx.getByRole('button', { name: 'Step', exact: true }).click(); await r.waitForTimeout(900);
    ok(/rotate\(0 /.test(await rx.locator('.rlw-wheel').getAttribute('transform')), 'reduced motion: wheel does not rotate');
    ok(/0\.5 s/.test(await rx.locator('.rlw-ex-read').innerText()), 'reduced motion: time still updates');
    await r.context().close();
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
    const ed = () => w.locator('textarea:visible'), fb = () => w.locator('.rlw-stage:visible .rlw-feedback').innerText();
    const check = () => w.getByRole('button', { name: 'Check code' }).click();
    const refNear = async () => { const a = await w.locator('.rlw-ref').boundingBox(), b = await ed().boundingBox(); return b.y - a.y - a.height; };
    ok(/forward, 25/.test(await ed().inputValue()), 'stage 1 starts from the working program'); await check(); ok(/direction/.test(await fb()), 'stage 1 names the first difference');
    await ed().fill('Motor1.spin(reverse, 30, percent);\nwait(1, seconds);\nMotor1.stop();'); await check(); ok(/matches the goal/.test(await fb()), 'stage 1 answer');
    const gaps = [await refNear()];
    await w.getByRole('button', { name: '2. Write your own' }).click(); gaps.push(await refNear());
    await ed().fill('Motor1.spin(forward, 40, percent)\nwait(3, seconds);\nMotor1.stop();'); await check(); ok(/stop the program from compiling/.test(await fb()), 'stage 2 syntax feedback');
    await ed().fill('// mine\nMotor1.spin( forward , 40 , percent ) ;\n\nwait(3,seconds); Motor1.stop();'); await check(); ok(/complete program/.test(await fb()), 'stage 2 answer with other formatting');
    await w.getByRole('button', { name: 'Next' }).click(); gaps.push(await refNear()); ok(await w.locator('.rlw-strip').isVisible(), 'stage 3 timeline');
    const parts = await w.locator('.rlw-strip-bar span').evaluateAll(e => e.map(x => x.getBoundingClientRect().width)); ok(Math.abs(parts[2] / parts[0] - 2) < .05 && Math.abs(parts[1] / parts[0] - 1) < .05, 'strip is 1:1:2');
    await w.getByRole('button', { name: 'Hint' }).click(); ok(/Hint 1/.test(await fb()), 'hint');
    await w.locator('.rlw-stage:visible summary').click(); await ed().fill(await w.locator('.rlw-stage:visible .rlw-example code').innerText()); await check(); ok(/matches the goal/.test(await fb()), 'stage 3 example passes');
    ok(gaps.every(g => g >= 0 && g < 90), 'reference sits directly above every editor: ' + gaps);
    await w.getByRole('button', { name: '1. Modify a program' }).click(); ok(/reverse, 30/.test(await ed().inputValue()), 'stage text kept');
    await ed().fill('<img src=x onerror=alert(1)>'); await check(); ok(await w.locator('img').count() === 0, 'student text is never markup');
    const dbg = p.locator('.rlw-practice').first(); await dbg.getByRole('button', { name: 'Check code' }).click(); ok(/semicolon/.test(await dbg.locator('.rlw-feedback').innerText()), 'debug exercise');
    ok(!p.errors.length, 'console: ' + p.errors); await p.context().close();
  });

  await section('terms, glossary and code blocks', async () => {
    const p = await open(); const t = p.locator('button.rlw-term').first(), pop = p.locator('.rlw-pop');
    await t.focus(); await p.keyboard.press('Enter'); ok(await pop.isVisible(), 'popup opens from the keyboard'); await p.keyboard.press('Escape'); ok(await pop.isHidden(), 'Escape closes');
    await p.mouse.move(0, 0); await t.hover(); await p.waitForTimeout(300); ok(await pop.isVisible(), 'popup opens on hover');
    await pop.hover(); await p.waitForTimeout(500); ok(await pop.isVisible(), 'pointer can rest on the popup'); await p.mouse.move(0, 0); await p.waitForTimeout(500); ok(await pop.isHidden(), 'closes after leaving');
    const g = p.locator('.rlw-glossary'); await g.locator('summary').click();
    ok(new Set(await g.locator('dt').evaluateAll(e => e.map(x => Math.round(x.getBoundingClientRect().left)))).size === 1, 'glossary is one column');
    const code = await p.locator('.md-content pre code').allTextContents(); ok(code.some(c => c.trim() === 'int main() {\n    // Initializing Robot Configuration. DO NOT REMOVE!\n    vexcodeInit();\n\n    // Begin project code\n    Motor1.spin(forward, 25, percent);\n    wait(2, seconds);\n    Motor1.stop();\n}'), 'main example is exact');
    await p.context().close();
  });

  await section('without JavaScript', async () => {
    const p = await open({ javaScriptEnabled: false });
    ok(await p.locator('.rlw-q:visible').count() === await p.locator('.rlw-q').count(), 'every question is readable');
    ok(await p.locator('.rlw-stage:visible').count() === 4, 'every exercise is readable'); ok(await p.locator('.rlw-q-answer summary:visible').count() >= 8, 'answers can be opened');
    ok(await p.locator('.rlw-glossary summary').isVisible(), 'glossary');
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
        if (width === 390 && !mode) { const a = await p.locator('.rlw-ex-stage').boundingBox(), b = await p.locator('.rlw-explorer .rlw-controls').boundingBox(), c = await p.locator('.rlw-ex-code').boundingBox(); ok(b.y + b.height - c.y < 700, 'code, wheel and controls share a phone screen: ' + (b.y + b.height - c.y) + ' ' + a.height); }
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
      await p.locator('#command-reference').getByRole('button', { name: 'Next' }).click(); await p.locator('.rlw-theme-button').click(); await scan(p, name + ' P1 stage 2 and menu');
      for (const [url, act] of [[ROADMAP], [ROADMAP, q => q.locator('#roadmap-p1 .rlw-node-link').click()], [BASE + 'programming/topics/p2/'], [BASE + 'reference/math/'], [BASE]]) {
        await p.goto(url); if (act) await act(p); await p.evaluate(AXE); await scan(p, `${name} ${url.slice(BASE.length) || 'home'}${act ? ' dialog' : ''}`);
      }
      await p.context().close();
    }
  });

  await browser.close(); console.log(`${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0);
})();
