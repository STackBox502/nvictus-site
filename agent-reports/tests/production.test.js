#!/usr/bin/env node
// Production Director test — phone-first discovery-call flow.
// Usage: node agent-reports/tests/production.test.js [URL]   (default http://localhost:8787/)
// Exits 1 if any check fails. Uses fake data only; the one valid submission is named "[Production] ...".
//
// Checks (390x844-class phone, iPhone 13 profile in Chromium):
//   T1  tap targets in nav, hero CTA and form are >= 44x44 CSS px (WCAG 2.5.5 AAA / Apple HIG)
//   T2  input types + autocomplete for phone keyboards/autofill (email, tel)
//   E1  empty submit: stays on page, inbox unchanged, VISIBLE inline error text linked to #name
//       (aria-invalid="true" + aria-describedby -> element with text)              <- the improvement
//   E2  bad email ("dana.sample"): stays on page, visible inline error linked to #email  <- the improvement
//   E3  whitespace-only name: stays on the branded page (no server error page), inbox unchanged
//   E4  JS disabled, empty submit: browser blocks it, inbox unchanged (progressive enhancement holds)
//   H1  valid sample lead: confirmation shows the name, record appears in /demo/inbox
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8787/';
const PHONE = { ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' };
const FORM = 'form[name="discovery-call"]';
const results = [];
const check = (id, ok, detail) => { results.push({ id, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${id}  ${detail}`); };
const inbox = async () => (await (await fetch(new URL('/demo/inbox', BASE))).json());

async function openAtForm(browser, opts = {}) {
  const ctx = await browser.newContext({ ...PHONE, ...opts });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'load' });
  await page.locator(FORM).scrollIntoViewIfNeeded();
  return { ctx, page };
}

// Returns { onForm, invalid, describedText, visible } for a field after a submit attempt.
async function fieldError(page, id) {
  return page.evaluate((id) => {
    const el = document.getElementById(id);
    if (!el) return { onForm: false };
    const ref = el.getAttribute('aria-describedby');
    const desc = ref ? ref.split(/\s+/).map(r => document.getElementById(r)).filter(Boolean) : [];
    const vis = e => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return !e.hidden && r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && +cs.opacity > 0; };
    const shown = desc.filter(vis);
    return { onForm: true, invalid: el.getAttribute('aria-invalid'), describedText: shown.map(e => e.textContent.trim()).join(' '), visible: shown.length > 0 };
  }, id);
}

async function submitAttempt(page) {
  const before = page.url();
  await page.tap(`${FORM} button[type=submit]`);
  await page.waitForTimeout(700);
  return { navigated: page.url() !== before || !(await page.$(FORM)) };
}

(async () => {
  const browser = await chromium.launch();
  try {
    // ---------- T1 tap targets ----------
    {
      const ctx = await browser.newContext(PHONE);
      const page = await ctx.newPage();
      await page.goto(BASE, { waitUntil: 'load' });
      const sizes = async (sel) => page.$$eval(sel, els => els.map(e => { const r = e.getBoundingClientRect(); return { t: (e.innerText || e.getAttribute('aria-label') || e.id).trim().replace(/\s+/g, ' ').slice(0, 28), w: r.width, h: r.height }; }).filter(s => s.w > 0 && s.h > 0));
      let targets = await sizes('.nav-logo, #navToggle, .hero-ctas a, ' + `${FORM} input:not([type=hidden]), ${FORM} button`);
      await page.tap('#navToggle'); await page.waitForTimeout(250);
      targets = targets.concat(await sizes('#navMobile a'));
      const small = targets.filter(s => s.w < 44 || s.h < 44);
      check('T1 tap targets >=44x44', targets.length >= 10 && small.length === 0,
        `${targets.length} measured, ${small.length} under 44px${small.length ? ': ' + small.map(s => `${s.t} ${s.w.toFixed(0)}x${s.h.toFixed(0)}`).join('; ') : ''}`);
      // ---------- T2 input types ----------
      const a = await page.$$eval(`${FORM} input:not([type=hidden])`, els => Object.fromEntries(els.map(e => [e.id, `${e.type}/${e.getAttribute('autocomplete')}`])));
      check('T2 keyboard types + autocomplete', a.name === 'text/name' && a.email === 'email/email' && a.phone === 'tel/tel', JSON.stringify(a));
      await ctx.close();
    }

    const startCount = (await inbox()).length;

    // ---------- E1 empty submit ----------
    {
      const { ctx, page } = await openAtForm(browser);
      const { navigated } = await submitAttempt(page);
      const f = await fieldError(page, 'name');
      const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
      check('E1 empty submit -> visible inline error on name', !navigated && f.invalid === 'true' && f.visible && f.describedText.length > 0,
        `navigated=${navigated} aria-invalid=${f.invalid} visibleText="${f.describedText || ''}" focus=${focused}`);
      await ctx.close();
    }
    // ---------- E2 bad email ----------
    {
      const { ctx, page } = await openAtForm(browser);
      await page.fill('#name', '[Production] Bad Email Probe');
      await page.fill('#email', 'dana.sample');
      const { navigated } = await submitAttempt(page);
      const f = await fieldError(page, 'email');
      check('E2 bad email -> visible inline error on email', !navigated && f.invalid === 'true' && f.visible && f.describedText.length > 0,
        `navigated=${navigated} aria-invalid=${f.invalid} visibleText="${f.describedText || ''}"`);
      await ctx.close();
    }
    // ---------- E3 whitespace-only name ----------
    {
      const { ctx, page } = await openAtForm(browser);
      await page.fill('#name', '   ');
      await page.fill('#email', 'production.spaces@example.com');
      const { navigated } = await submitAttempt(page);
      const title = await page.title();
      check('E3 whitespace name stays on branded page', !navigated, `navigated=${navigated} title="${title}"`);
      await ctx.close();
    }
    // ---------- E4 JS disabled ----------
    {
      const { ctx, page } = await openAtForm(browser, { javaScriptEnabled: false });
      const { navigated } = await submitAttempt(page);
      const msg = await page.$eval('#name', e => e.validationMessage).catch(() => '');
      check('E4 JS off: empty submit still blocked', !navigated && msg.length > 0, `navigated=${navigated} native="${msg}"`);
      await ctx.close();
    }
    const afterInvalid = (await inbox()).length;
    check('E* inbox unchanged by invalid attempts', afterInvalid === startCount, `before=${startCount} after=${afterInvalid}`);

    // ---------- H1 happy path ----------
    {
      const id = Date.now().toString(36);
      const lead = { name: `[Production] Test Lead ${id}`, email: `production.test+${id}@example.com`, phone: '(502) 555-0198', business: 'Sample bakery' };
      const { ctx, page } = await openAtForm(browser);
      for (const [k, v] of Object.entries(lead)) await page.fill('#' + k, v);
      await Promise.all([page.waitForNavigation({ timeout: 5000 }).catch(() => null), page.tap(`${FORM} button[type=submit]`)]);
      const body = await page.textContent('body');
      const rec = (await inbox()).find(r => r.email === lead.email);
      check('H1 valid lead -> confirmation + inbox record', body.includes(lead.name) && rec && rec.name === lead.name && rec.phone === lead.phone,
        `confirmation=${body.includes(lead.name)} record=${rec ? 'found' : 'missing'}`);
      await ctx.close();
    }
  } catch (err) {
    check('runner', false, err.message);
  } finally {
    await browser.close();
  }
  const failed = results.filter(r => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed against ${BASE}`);
  process.exit(failed.length ? 1 : 0);
})();
