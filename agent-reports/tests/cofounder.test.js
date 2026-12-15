#!/usr/bin/env node
// Cofounder agent test: phone-ready booking section + verified sample-lead handoff.
// Usage: NODE_PATH=$(npm root -g) node agent-reports/tests/cofounder.test.js [baseUrl]
// Default baseUrl: http://localhost:8787  (the local demo harness, demo/server.py)
// Exits 0 if every check passes, 1 if any check fails, 2 on a crash.
// Submits ONE clearly fake lead named "[Cofounder] ..." to the harness inbox.
const { chromium } = require('playwright');

const BASE = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, '');
const results = [];
const check = (name, pass, detail = '') => {
  results.push(pass);
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -- ' + detail : ''}`);
};

(async () => {
  const t0 = Date.now();
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  });
  const page = await ctx.newPage();
  const jsErrors = [];
  page.on('pageerror', e => jsErrors.push(String(e)));
  await page.goto(BASE + '/', { waitUntil: 'load' });

  // 1. Phone-ready basics at 390px.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check('no horizontal overflow at 390px', overflow <= 0, `${overflow}px`);
  check('no JS errors on load', jsErrors.length === 0, jsErrors.join(' | '));

  const form = page.locator('form[name="discovery-call"]');
  check('discovery-call form present', (await form.count()) === 1);
  await form.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900); // .reveal transition

  const controls = await form.evaluate(f =>
    [...f.querySelectorAll('input:not([type=hidden]), button')].map(e => {
      const r = e.getBoundingClientRect();
      return { name: e.name || e.textContent.trim(), h: r.height, fs: parseFloat(getComputedStyle(e).fontSize), tag: e.tagName };
    }));
  const shortTargets = controls.filter(c => c.h < 44).map(c => c.name);
  check('form tap targets >= 44px tall', shortTargets.length === 0, shortTargets.join(', '));
  const zoomy = controls.filter(c => c.tag === 'INPUT' && c.fs < 16).map(c => c.name);
  check('inputs >= 16px (no iOS focus zoom)', zoomy.length === 0, zoomy.join(', '));

  // 2. Honest Convert step: the lead is told what happens after they press submit.
  const next = await form.evaluate(f => {
    const btn = f.querySelector('button[type=submit]');
    const ids = (btn.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    const described = ids.map(id => document.getElementById(id)).filter(Boolean);
    const el = described.find(d => f.contains(d));
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), visible: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' };
  });
  check('submit button is described by a visible "what happens next" note in the form',
    !!(next && next.visible && /email/i.test(next.text) && /repl/i.test(next.text)),
    next ? JSON.stringify(next.text) : 'no aria-describedby note found');

  // 3. No calendar CTA that only jumps to an in-page anchor (promises a calendar that isn't there).
  const fakeCal = await page.evaluate(() =>
    [...document.querySelectorAll('a')]
      .filter(a => /calendar|pick a time|schedule/i.test(a.textContent))
      .filter(a => (a.getAttribute('href') || '').startsWith('#'))
      .map(a => `${a.textContent.trim()} -> ${a.getAttribute('href')}`));
  check('no calendar/scheduling link that is only an in-page anchor', fakeCal.length === 0, fakeCal.join('; '));

  // 4. Verified handoff: fake lead -> confirmation -> lands in inbox with every field intact.
  const tag = Date.now().toString(36);
  const lead = {
    name: `[Cofounder] Test Lead ${tag}`,
    email: `cofounder.test.${tag}@example.com`,
    phone: '(502) 555-0199',
    business: 'Fake test bakery, 2 staff (sample data)',
  };
  for (const [k, v] of Object.entries(lead)) await page.fill(`#${k}`, v);
  const [resp] = await Promise.all([
    page.waitForNavigation(),
    page.click('form[name="discovery-call"] button[type=submit]'),
  ]);
  const confirmText = await page.textContent('body');
  check('submit returns 200 confirmation naming the reply email',
    resp && resp.status() === 200 && confirmText.includes(lead.email), `status ${resp && resp.status()}`);

  const inboxResp = await page.request.get(BASE + '/demo/inbox');
  const inbox = inboxResp.ok() ? await inboxResp.json() : [];
  const rec = inbox.find(r => r.name === lead.name);
  const fieldsOk = rec && rec.form === 'discovery-call' &&
    ['email', 'phone', 'business'].every(k => rec[k] === lead[k]);
  check('lead record in inbox with form name + all 4 fields', !!fieldsOk, rec ? JSON.stringify(rec) : 'record not found');

  await browser.close();
  const failed = results.filter(r => !r).length;
  console.log(`\n${results.length - failed}/${results.length} passed against ${BASE} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(2); });
