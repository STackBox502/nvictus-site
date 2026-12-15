#!/usr/bin/env node
/*
 * Growth Analyst check: NVICTUS discovery-call form (Capture step), mobile + desktop.
 *
 * Plain node + the preinstalled `playwright` package. No test runner, no installs.
 *
 *   node agent-reports/tests/growth.spec.js [baseUrl] [--core-only] [--axe <path/to/axe.min.js>] [--json <out.json>]
 *
 *   baseUrl      default http://localhost:8787/  (demo/server.py, which mimics Netlify Forms
 *                and exposes the local test inbox at GET /demo/inbox)
 *   --core-only  skip the improvement check (attribution hidden fields). Without it the
 *                test FAILS on the current index.html by design: that check is the
 *                acceptance test for agent-reports/patches/growth.diff.
 *   --axe        optional path to axe.min.js (or env AXE_CORE_PATH). If given, runs an
 *                axe-core scan at both widths; fails only on critical/serious violations
 *                inside the form. Page-wide violations are reported, not failed.
 *   --json       write full results (incl. axe details) to a file.
 *
 * Exits 0 if every non-informational check passes, 1 otherwise.
 * Uses fake data only: every submitted name starts with "[Growth]" and uses example.com.
 */
const { chromium } = require('playwright');
const fs = require('fs');

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : undefined; };
const optValues = new Set([opt('--axe'), opt('--json')].filter(Boolean));
const BASE = new URL(args.find((a) => !a.startsWith('--') && !optValues.has(a)) || process.env.BASE_URL || 'http://localhost:8787/');
const CORE_ONLY = flag('--core-only');
const AXE_PATH = opt('--axe') || process.env.AXE_CORE_PATH;
const JSON_OUT = opt('--json');
const RUN = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const VIEWPORTS = [
  { label: 'mobile', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
  { label: 'desktop', viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];
// Labels matched by prefix so copy tweaks like "Phone (optional)" don't break the check.
const FIELDS = [
  { label: /^Name\b/, name: 'name', type: 'text', required: true },
  { label: /^Email\b/, name: 'email', type: 'email', required: true },
  { label: /^Phone\b/, name: 'phone', type: 'tel', required: false },
  { label: /^What's your business\?/, name: 'business', type: 'text', required: false },
];

const results = [];
function record(width, check, pass, evidence, kind = 'core') {
  results.push({ width, check, result: pass === null ? 'INFO' : pass ? 'PASS' : 'FAIL', evidence, kind });
}

async function inbox() {
  const res = await fetch(new URL('/demo/inbox', BASE));
  if (!res.ok) throw new Error(`inbox HTTP ${res.status}`);
  return res.json();
}
async function waitForRecord(email, timeoutMs = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const rows = (await inbox()).filter((r) => r.email === email);
    if (rows.length) return rows;
    await new Promise((r) => setTimeout(r, 200));
  }
  return [];
}

async function revealWholePage(page) {
  // .reveal elements start at opacity 0 until IntersectionObserver fires; scroll through so
  // axe and visibility checks see the page as a visitor would.
  // The page sets scroll-behavior: smooth, so force instant jumps or the loop outruns the scroll.
  await page.evaluate(async () => {
    const step = Math.max(200, Math.floor(window.innerHeight * 0.6));
    for (let y = 0; y <= document.documentElement.scrollHeight; y += step) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 80));
    }
  });
  await page.waitForFunction(() => [...document.querySelectorAll('.reveal')].every((e) => e.classList.contains('visible')), null, { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(1500); // longest reveal transition (0.7s + stagger delay)
}

async function runViewport(browser, vp) {
  const W = vp.label;
  const ctx = await browser.newContext({ viewport: vp.viewport, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor });
  const page = await ctx.newPage();
  const thirdParty = new Set();
  const posts = [];
  page.on('request', (req) => {
    const u = new URL(req.url());
    if (u.origin !== BASE.origin && !u.protocol.startsWith('data')) thirdParty.add(u.origin);
    if (req.method() === 'POST') posts.push(req.url());
  });

  // UTM-tagged landing so the same single submission also exercises attribution capture.
  const landing = new URL(BASE);
  landing.searchParams.set('utm_source', 'growthtest');
  landing.searchParams.set('utm_medium', 'qa');
  landing.searchParams.set('utm_campaign', `run-${RUN}`);
  const resp = await page.goto(landing.href, { waitUntil: 'load' });
  record(W, 'Page loads', resp.ok(), `HTTP ${resp.status()} ${landing.pathname}${landing.search}`);

  const form = page.locator('form[name="discovery-call"]');
  const formAttrs = await form.evaluate((f) => ({
    method: f.getAttribute('method'), netlify: f.hasAttribute('netlify') || f.getAttribute('data-netlify') === 'true',
    action: f.getAttribute('action'), honeypot: f.getAttribute('netlify-honeypot'),
    formName: (f.querySelector('input[name="form-name"]') || {}).value,
  }));
  record(W, 'Form wired for Netlify (POST, netlify attr, form-name)', formAttrs.method?.toUpperCase() === 'POST' && formAttrs.netlify && formAttrs.formName === 'discovery-call',
    `method=${formAttrs.method} netlify=${formAttrs.netlify} form-name=${formAttrs.formName}`);
  record(W, 'Spam honeypot / custom success page', null,
    `netlify-honeypot=${formAttrs.honeypot ?? 'none'}; action=${formAttrs.action ?? 'none (Netlify generic success page in production)'}`, 'info');

  // Hero CTA -> form
  const cta = page.locator('.hero a.btn-primary[href="#book"]');
  if (vp.hasTouch) await cta.tap(); else await cta.click();
  const nameInput = page.locator('#name');
  // Smooth scroll: wait until scrollY is stable for 5 samples (500ms) before measuring.
  const t0 = Date.now();
  let lastY = -1, stable = 0;
  while (Date.now() - t0 < 6000 && stable < 5) {
    await page.waitForTimeout(100);
    const y = await page.evaluate(() => scrollY);
    stable = y === lastY ? stable + 1 : 0; lastY = y;
  }
  const settleMs = Date.now() - t0;
  const ctaPos = await page.evaluate(() => {
    const r = document.querySelector('#name').getBoundingClientRect();
    const b = document.querySelector('.discovery-form button[type="submit"]').getBoundingClientRect();
    return { hash: location.hash, nameTop: Math.round(r.top), nameBottom: Math.round(r.bottom), submitBottom: Math.round(b.bottom), vh: innerHeight };
  });
  const nameInView = ctaPos.nameTop >= 0 && ctaPos.nameBottom <= ctaPos.vh;
  record(W, `Hero CTA ${vp.hasTouch ? 'tap' : 'click'} reaches form (Name field in viewport)`, ctaPos.hash === '#book' && nameInView,
    `hash=${ctaPos.hash}; scroll settled in ~${settleMs}ms; Name field y=${ctaPos.nameTop}-${ctaPos.nameBottom}px of ${ctaPos.vh}px viewport`);
  record(W, 'Submit button also in viewport after CTA', null,
    `submit bottom y=${ctaPos.submitBottom}px of ${ctaPos.vh}px (${ctaPos.submitBottom <= ctaPos.vh ? 'visible' : 'needs scroll'})`, 'info');
  const opaque = await page.waitForFunction(() => getComputedStyle(document.querySelector('form[name="discovery-call"]')).opacity === '1', null, { timeout: 3000 }).then(() => true, () => false);
  record(W, 'Form fully visible after CTA (reveal fade completes, no scrolling)', opaque,
    `opacity=${await form.evaluate((f) => getComputedStyle(f).opacity)}; class="${await form.getAttribute('class')}"`);

  // Labels / field semantics
  const fieldFacts = [];
  let labelsOk = true;
  for (const f of FIELDS) {
    const byLabel = page.locator('form[name="discovery-call"]').getByLabel(f.label);
    const n = await byLabel.count();
    const facts = n === 1 ? await byLabel.evaluate((el) => ({ name: el.name, type: el.type, required: el.required, autocomplete: el.autocomplete, h: Math.round(el.getBoundingClientRect().height), fs: parseFloat(getComputedStyle(el).fontSize) })) : null;
    const ok = n === 1 && facts.name === f.name && facts.type === f.type && facts.required === f.required;
    labelsOk = labelsOk && ok;
    fieldFacts.push(facts ? `${f.name}->${facts.name}[${facts.type}${facts.required ? ',req' : ''},ac=${facts.autocomplete},${facts.h}px,${facts.fs}px font]` : `${f.label}: ${n} matches`);
  }
  record(W, 'All 4 fields programmatically labelled; name/email required', labelsOk, fieldFacts.join('; '));

  const sizes = await page.evaluate(() => [...document.querySelectorAll('.discovery-form input:not([type=hidden]), .discovery-form button')]
    .map((e) => ({ h: e.getBoundingClientRect().height, fs: parseFloat(getComputedStyle(e).fontSize), tag: e.tagName })));
  const minH = Math.min(...sizes.map((s) => s.h));
  const minFs = Math.min(...sizes.filter((s) => s.tag === 'INPUT').map((s) => s.fs));
  record(W, 'Touch targets >=44px tall; input font >=16px (no iOS zoom)', minH >= 44 && minFs >= 16, `min control height=${minH.toFixed(1)}px; min input font=${minFs}px`);

  // Validation: empty submit is blocked and sends nothing
  const submit = page.locator('.discovery-form button[type="submit"]');
  const before = posts.length;
  const urlBefore = page.url();
  if (vp.hasTouch) await submit.tap(); else await submit.click();
  await page.waitForTimeout(1200);
  const v1 = await page.evaluate(() => ({ valid: document.querySelector('form[name="discovery-call"]').checkValidity(), msg: document.querySelector('#name').validationMessage, focused: document.activeElement && document.activeElement.id }));
  record(W, 'Empty submit blocked by required-field validation', posts.length === before && page.url() === urlBefore && !v1.valid,
    `POSTs sent=${posts.length - before}; url unchanged=${page.url() === urlBefore}; focus=#${v1.focused}; msg="${v1.msg}"`);

  // Name filled + malformed email: also blocked
  const badName = `[Growth] invalid-${RUN}-${W}`;
  await nameInput.fill(badName);
  await page.locator('#email').fill('not-an-email');
  if (vp.hasTouch) await submit.tap(); else await submit.click();
  await page.waitForTimeout(1200);
  const emailMsg = await page.locator('#email').evaluate((e) => e.validationMessage);
  record(W, 'Malformed email blocked client-side', posts.length === before, `POSTs sent=${posts.length - before}; email msg="${emailMsg}"`);

  // Valid sample lead
  const lead = {
    name: `[Growth] Test Owner ${W} ${RUN}`,
    email: `growth+${W}-${RUN}@example.com`,
    phone: '(502) 555-0199',
    business: "[Growth] O'Neil & Sons HVAC, 4 techs",
  };
  await nameInput.fill(lead.name);
  await page.locator('#email').fill(lead.email);
  await page.locator('#phone').fill(lead.phone);
  await page.locator('#business').fill(lead.business);
  const nav = page.waitForNavigation({ waitUntil: 'load' });
  if (vp.hasTouch) await submit.tap(); else await submit.click();
  const confResp = await nav;
  const confText = await page.locator('body').innerText();
  record(W, 'Valid submit -> confirmation page', confResp.status() === 200 && confText.includes(lead.name) && confText.includes(lead.email),
    `HTTP ${confResp.status()} "${(await page.title())}"; echoes name+email=${confText.includes(lead.name) && confText.includes(lead.email)}`);

  const rows = await waitForRecord(lead.email);
  const rec = rows[0] || {};
  const mismatched = Object.keys(lead).filter((k) => rec[k] !== lead[k]);
  record(W, 'Exactly one matching record in local inbox, all fields intact', rows.length === 1 && mismatched.length === 0 && rec.form === 'discovery-call',
    rows.length ? `records=${rows.length}; form=${rec.form}; received_at=${rec.received_at}; mismatched=${mismatched.join(',') || 'none'}; path=${rec.path}` : 'no record found within 5s');
  const leaked = (await inbox()).filter((r) => r.name === badName).length;
  record(W, 'Blocked attempts left nothing in inbox', leaked === 0, `records named "${badName}": ${leaked}`);

  // Improvement acceptance check: attribution captured as explicit fields (portable to Netlify).
  if (!CORE_ONLY) {
    const want = { utm_source: 'growthtest', utm_medium: 'qa', utm_campaign: `run-${RUN}` };
    const got = Object.fromEntries(Object.keys(want).map((k) => [k, rec[k]]));
    const ok = Object.keys(want).every((k) => rec[k] === want[k]) && typeof rec.landing_page === 'string' && rec.landing_page.length > 0;
    record(W, '[improvement] UTM + landing page stored as form fields', ok,
      `utm fields=${JSON.stringify(got)}; landing_page=${JSON.stringify(rec.landing_page)}; referrer=${JSON.stringify(rec.referrer)}`, 'improvement');
  }

  record(W, 'Third-party / analytics requests during session', null, thirdParty.size ? [...thirdParty].join(', ') : 'none (no analytics or tag requests observed)', 'info');

  // axe-core
  let axe = null;
  if (AXE_PATH) {
    const p2 = await ctx.newPage();
    await p2.goto(BASE.href, { waitUntil: 'load' });
    await revealWholePage(p2);
    await p2.addScriptTag({ path: AXE_PATH });
    axe = await p2.evaluate(async () => {
      const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }, resultTypes: ['violations', 'incomplete'] });
      const inForm = (n) => n.target.some((t) => { try { const el = document.querySelector(t); return !!(el && el.closest('#book')); } catch { return false; } });
      return {
        version: window.axe.version,
        violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length,
          formNodes: v.nodes.filter(inForm).map((n) => ({ target: n.target.join(' '), summary: n.failureSummary.split('\n').slice(0, 2).join(' ') })),
          sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })),
        incomplete: r.incomplete.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, formNodes: v.nodes.filter(inForm).length })),
      };
    });
    await p2.close();
    const byImpact = {};
    axe.violations.forEach((v) => { byImpact[v.impact] = (byImpact[v.impact] || 0) + 1; });
    const formSerious = axe.violations.filter((v) => ['critical', 'serious'].includes(v.impact) && v.formNodes.length);
    record(W, `axe-core ${axe.version}: page violations by impact (info)`, null,
      `${JSON.stringify(byImpact)}: ${axe.violations.map((v) => `${v.id}(${v.impact},${v.nodes})`).join(', ') || 'none'}`, 'info');
    record(W, 'axe-core: no critical/serious violations in #book form section', formSerious.length === 0,
      formSerious.length ? formSerious.map((v) => `${v.id}: ${v.formNodes.map((n) => n.target).join(' | ')}`).join('; ') :
        `form-section violations (any impact): ${axe.violations.filter((v) => v.formNodes.length).map((v) => `${v.id}(${v.impact})`).join(', ') || 'none'}`, 'axe');
  }

  await ctx.close();
  return { label: W, lead, axe };
}

(async () => {
  const browser = await chromium.launch();
  const out = { base: BASE.href, run: RUN, coreOnly: CORE_ONLY, startedAt: new Date().toISOString(), viewports: [] };
  try {
    for (const vp of VIEWPORTS) out.viewports.push(await runViewport(browser, vp));
  } catch (e) {
    record('-', 'Test harness error', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' '));
  } finally {
    await browser.close();
  }
  out.results = results;
  const pad = (s, n) => String(s).padEnd(n);
  console.log(`\nGrowth form check  base=${BASE.href}  run=${RUN}${CORE_ONLY ? '  (core only)' : ''}`);
  for (const r of results) console.log(`${pad(r.result, 5)} ${pad(r.width, 8)} ${r.check}\n      ${r.evidence}`);
  const failed = results.filter((r) => r.result === 'FAIL');
  console.log(`\n${results.filter((r) => r.result === 'PASS').length} passed, ${failed.length} failed, ${results.filter((r) => r.result === 'INFO').length} info`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out, null, 2));
  process.exit(failed.length ? 1 : 0);
})();
