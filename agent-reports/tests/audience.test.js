#!/usr/bin/env node
// Audience Intelligence test: "ask what tools the owner already uses" in the lead form.
// Patch under test: agent-reports/patches/audience.diff
//
// Checks (exits 1 on the first failure):
//   1. The discovery-call form has a `tools` field with a visible label that says "optional".
//   2. The field is NOT required, and the form still requires only name and email
//      (guards against adding friction).
//   3. Mobile (375px): the new field is visible, at least 44px tall, and its placeholder is not clipped.
//   4. Capture -> Respond: submitting sample data puts `tools` into the local test inbox
//      (GET /demo/inbox) exactly as typed.
//
// Usage:  NODE_PATH=$(npm root -g) node agent-reports/tests/audience.test.js
//         BASE_URL=http://localhost:8797/ ...   (to point at a patched copy)
// Data: fake only; the submitted name starts with "[Audience]". It submits once,
// and only when checks 1-3 pass, so a run against the unpatched page adds nothing to the inbox.

const { chromium } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:8787/';
const FORM = 'form[name="discovery-call"]';

let failed = false;
const ok = (msg) => console.log(`PASS  ${msg}`);
const fail = (msg) => { console.log(`FAIL  ${msg}`); failed = true; };

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(BASE, { waitUntil: 'load' });

    // 1. Field and label
    const tools = await page.$(`${FORM} [name="tools"]`);
    if (!tools) {
      fail('form has a field named "tools"');
      return;
    }
    ok('form has a field named "tools"');
    const id = await tools.getAttribute('id');
    const labelText = id ? await page.textContent(`${FORM} label[for="${id}"]`).catch(() => null) : null;
    if (labelText && /optional/i.test(labelText)) ok(`label present and marked optional: "${labelText.trim()}"`);
    else fail(`tools field needs a <label for> that says "optional" (got: ${JSON.stringify(labelText)})`);

    // 2. Optional + no new friction
    const required = await page.$$eval(`${FORM} [required]`, (els) => els.map((e) => e.name).sort());
    if (await tools.evaluate((e) => e.required)) fail('tools field must not be required');
    else ok('tools field is not required');
    if (JSON.stringify(required) === JSON.stringify(['email', 'name'])) ok('only name and email are required');
    else fail(`required fields changed: ${JSON.stringify(required)} (expected ["email","name"])`);

    // 3. Mobile visibility / tap size
    const mobile = await browser.newPage({ viewport: { width: 375, height: 812 } });
    await mobile.goto(BASE, { waitUntil: 'load' });
    const m = mobile.locator(`${FORM} [name="tools"]`);
    await m.scrollIntoViewIfNeeded();
    const box = await m.boundingBox();
    if (box && (await m.isVisible()) && box.height >= 44 && box.x >= 0 && box.x + box.width <= 375) {
      ok(`mobile 375px: visible, ${Math.round(box.width)}x${Math.round(box.height)}px, no overflow`);
    } else fail(`mobile 375px: field hidden, too small or overflowing (${JSON.stringify(box)})`);
    const fit = await m.evaluate((e) => {
      const c = document.createElement('canvas').getContext('2d');
      const s = getComputedStyle(e);
      c.font = `${s.fontSize} ${s.fontFamily}`;
      return { text: Math.round(c.measureText(e.placeholder || '').width),
               box: Math.round(e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) };
    });
    if (fit.text <= fit.box) ok(`mobile 375px: placeholder fits (${fit.text}px <= ${fit.box}px)`);
    else fail(`mobile 375px: placeholder clipped (${fit.text}px > ${fit.box}px)`);
    await mobile.close();

    if (failed) return; // do not submit if the form is not right

    // 4. Capture -> Respond: value reaches the local test inbox
    const tag = Date.now().toString(36);
    const name = `[Audience] Tools test ${tag}`;
    const toolsValue = 'Square, QuickBooks (fake demo data)';
    await page.fill(`${FORM} [name="name"]`, name);
    await page.fill(`${FORM} [name="email"]`, `audience.${tag}@example.com`);
    await page.fill(`${FORM} [name="business"]`, 'Sample bakery, 2 staff (fake demo data)');
    await page.fill(`${FORM} [name="tools"]`, toolsValue);
    await Promise.all([page.waitForLoadState('load'), page.click(`${FORM} button[type="submit"]`)]);
    await page.waitForSelector('h1');
    const h1 = (await page.textContent('h1')) || '';
    if (/got it/i.test(h1)) ok(`confirmation page shown: "${h1.trim()}"`);
    else fail(`unexpected confirmation page: "${h1.trim()}"`);

    const res = await fetch(new URL('/demo/inbox', BASE));
    const inbox = await res.json();
    const rec = inbox.find((r) => r.name === name);
    if (rec && rec.tools === toolsValue) ok(`inbox record carries tools: "${rec.tools}"`);
    else fail(`inbox record missing or wrong tools value: ${JSON.stringify(rec)}`);
  } catch (err) {
    fail(`error: ${err.message}`);
  } finally {
    await browser.close();
    console.log(failed ? 'RESULT: FAIL' : 'RESULT: PASS');
    process.exit(failed ? 1 : 0);
  }
})();
