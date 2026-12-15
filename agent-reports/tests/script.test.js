#!/usr/bin/env node
/*
 * Scriptwriter promise-vs-delivery test for the NVICTUS landing page.
 *
 * Checks that the booking CTA block promises only what the rendered page and the
 * post-submit response actually deliver. Submits ONE fake lead (name starts with
 * "[Script]", example.com email) through the real form.
 *
 * Usage:  node agent-reports/tests/script.test.js [URL]
 *         URL defaults to http://localhost:8787/
 * Exit:   0 = all checks pass, 1 = at least one check failed, 2 = could not run.
 *
 * Requires the preinstalled `playwright` package (Chromium). Does not install anything.
 */
const { chromium } = require('playwright');

const URL_ARG = process.argv[2] || 'http://localhost:8787/';
const results = [];
const record = (id, name, ok, detail) => results.push({ id, name, status: ok === null ? 'SKIP' : ok ? 'PASS' : 'FAIL', detail });

// Phrases that turn a "zero pressure" CTA into a pressure CTA.
const PRESSURE_RE = /every (day|week|month) you wait|before it'?s too late|figures this out first|don'?t miss out|spots? (are )?(going|filling) fast|act now/i;
// What a post-submit message must say for a "Book ..." submit button to be honest.
const BOOKED_RE = /\b(you'?re booked|is booked|booking (is )?confirmed|confirmed for|see you (on|at)|calendar invite)\b/i;
const CALENDAR_LINK_RE = /calendar|pick a time|schedule/i;

(async () => {
  let browser;
  try {
    browser = await chromium.launch();
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const resp = await page.goto(URL_ARG, { waitUntil: 'load' });
    if (!resp || !resp.ok()) throw new Error(`GET ${URL_ARG} -> ${resp && resp.status()}`);

    // ---------- read the rendered page ----------
    const S = await page.evaluate((calSrc) => {
      const txt = el => (el ? el.innerText.replace(/\s+/g, ' ').trim() : '');
      const calRe = new RegExp(calSrc, 'i');
      const book = document.querySelector('#book');
      const form = document.querySelector('form[name="discovery-call"]');
      const inputs = form ? [...form.querySelectorAll('input:not([type=hidden])')].map(i => {
        const lab = form.querySelector(`label[for="${i.id}"]`);
        return { name: i.name, required: i.required, label: txt(lab) };
      }) : [];
      const submit = form && form.querySelector('[type=submit]');
      const links = sel => [...document.querySelectorAll(sel)].map(e => ({ text: txt(e), href: e.getAttribute('href') }));
      return {
        bookH2: txt(book && book.querySelector('h2')),
        bookText: txt(book),            // what a visitor reads BEFORE submitting
        formAction: form ? form.getAttribute('action') : null,
        submitText: txt(submit),
        inputs,
        ctas: links('a, button').filter(c => /minute/i.test(c.text)),
        calendarLinks: links('a').filter(c => calRe.test(c.text)),
      };
    }, CALENDAR_LINK_RE.source);
    if (!S.submitText) throw new Error('discovery-call form / submit button not found');

    // C1 — every CTA that names a call length names the same one (20).
    const lengths = [...new Set(S.ctas.map(c => (c.text.match(/(\d+)\s*-?\s*minute/i) || [])[1]).filter(Boolean))];
    record('C1', 'All CTAs state the same call length (20 min)', lengths.length === 1 && lengths[0] === '20',
      `lengths found in ${S.ctas.length} CTAs: [${lengths.join(', ')}]`);

    // C2 — a link that promises a calendar must go to a real scheduler, not back to #book.
    const dead = S.calendarLinks.filter(l => !l.href || l.href.startsWith('#'));
    record('C2', 'No calendar/"pick a time" link that just points back at the page', dead.length === 0,
      dead.length ? `dead: ${dead.map(d => `"${d.text}" -> ${d.href}`).join('; ')}` : `${S.calendarLinks.length} calendar link(s), all external`);

    // C3 — optional fields are labelled optional (so "required" is not a surprise and
    //      the form does not look like it demands a phone number).
    const unmarked = S.inputs.filter(i => !i.required && !/optional/i.test(i.label));
    record('C3', 'Non-required form fields are labelled "(optional)"', unmarked.length === 0,
      unmarked.length ? `unmarked: ${unmarked.map(i => `${i.name} ("${i.label}")`).join(', ')}` : S.inputs.map(i => `${i.name}${i.required ? '*' : ''}="${i.label}"`).join(', '));

    // C4 — the "zero pressure" heading is not undercut by pressure copy in the same block.
    const promisesNoPressure = /zero pressure|no pressure/i.test(S.bookH2 + ' ' + S.bookText);
    const pressureHit = (S.bookText.match(PRESSURE_RE) || [])[0];
    record('C4', '"Zero pressure" block contains no pressure/fear line', !(promisesNoPressure && pressureHit),
      pressureHit ? `found: "${pressureHit}"` : 'none found');

    // C5 — before submitting, the visitor is told what happens next (reply by email).
    const statesNext = /email/i.test(S.bookText) && /\b(reply|replies|respond|get back)\b/i.test(S.bookText);
    record('C5', 'CTA block says what happens after submit (reply by email)', statesNext,
      statesNext ? 'next step stated' : 'no "we reply by email" step in #book');

    // ---------- submit one fake lead ----------
    const stamp = Date.now().toString(36);
    const lead = {
      name: `[Script] Test Lead ${stamp}`,
      email: `script.test+${stamp}@example.com`,
      phone: '(502) 555-0199',
      business: '[Script] sample data - HVAC, 4 techs',
    };
    const form = page.locator('form[name="discovery-call"]');
    await form.locator('#name').fill(lead.name);
    await form.locator('#email').fill(lead.email);
    await form.locator('#phone').fill(lead.phone);
    await form.locator('#business').fill(lead.business);
    const [nav] = await Promise.all([
      page.waitForNavigation({ waitUntil: 'load' }),
      form.locator('[type=submit]').click(),
    ]);
    const postStatus = nav ? nav.status() : 0;
    const post = (await page.locator('body').innerText()).replace(/\s+/g, ' ').trim();

    // A static thank-you page cannot echo the name, so either acknowledgement counts.
    const acked = post.includes(lead.name) || /\b(received|got it|thank)/i.test(post);
    record('C6', 'Submit returns a success page that acknowledges the request', postStatus === 200 && acked,
      `HTTP ${postStatus}; "${post.slice(0, 160)}"`);

    // C7 — the submit button verb matches what the response delivers.
    const saysBook = /\bbook\b/i.test(S.submitText);
    const deliversBooking = BOOKED_RE.test(post);
    record('C7', 'Submit button verb matches the response ("Book" only if a time is confirmed)', !saysBook || deliversBooking,
      `button="${S.submitText}"; response ${deliversBooking ? 'confirms a booking' : 'does NOT confirm a booked time'}`);

    // C8 — the response keeps the page's promises: same call length, same reply channel.
    const postLen = (post.match(/(\d+)\s*-?\s*minute/i) || [])[1];
    const postEmail = /\b(reply|replies|respond|get back)\b/i.test(post) && (/email/i.test(post) || post.includes(lead.email));
    record('C8', 'Response repeats the 20-min call and says we reply by email', postLen === '20' && postEmail,
      `length=${postLen || 'none'}; email-reply step=${postEmail}`);

    // C9 — the lead actually landed in the local test inbox (demo harness only).
    const inboxUrl = new URL('/demo/inbox', URL_ARG).toString();
    const ib = await ctx.request.get(inboxUrl).catch(() => null);
    if (ib && ib.ok()) {
      const rows = await ib.json().catch(() => []);
      const hit = Array.isArray(rows) && rows.find(r => r.name === lead.name && r.email === lead.email);
      record('C9', 'Lead captured in local test inbox', !!hit, hit ? `received_at ${hit.received_at}` : `not found among ${rows.length} rows`);
    } else {
      record('C9', 'Lead captured in local test inbox', null, `no inbox at ${inboxUrl} (not the demo harness)`);
    }

    // Informational: a custom success page is configured only if the form has an action.
    console.log(`info: form action=${S.formAction === null ? '(none -> on Netlify the default generic success page is shown)' : S.formAction}`);
  } catch (err) {
    console.error(`could not run: ${err.message}`);
    if (browser) await browser.close();
    process.exit(2);
  }
  await browser.close();

  console.log(`\nScript promise-vs-delivery test — ${URL_ARG}`);
  for (const r of results) console.log(`${r.status.padEnd(4)} ${r.id} ${r.name}\n       ${r.detail}`);
  const failed = results.filter(r => r.status === 'FAIL');
  console.log(`\n${results.length - failed.length}/${results.length} not failing${failed.length ? ` — FAILED: ${failed.map(f => f.id).join(', ')}` : ''}`);
  process.exit(failed.length ? 1 : 0);
})();
