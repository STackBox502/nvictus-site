#!/usr/bin/env node
// Creative test: the booking block (#book) offers ONE honest primary action.
//
// usage: node agent-reports/tests/creative.test.js [url]   (default http://localhost:8787/)
// Exits 0 if every check passes, 1 if any fails, 2 if the page cannot be loaded.
// Read-only: it never submits the form, so it adds nothing to the test inbox.
//
// Checks (run at 390x844 and 1280x800):
//   1. No in-page link points at the section it already sits in (a no-op click),
//      and every in-page link targets an id that exists.
//   2. #book holds exactly one action, the discovery-call form's submit button.
//   3. That button's label matches the hero's primary CTA (same name, same action).
//   4. A visible "what happens next" note is tied to the button by aria-describedby,
//      discloses AI use, and says a person checks the reply.
//   5. That note's text contrast against the page background is at least 4.5:1.
//   6. No horizontal overflow at either width.
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://localhost:8787/';
const VIEWPORTS = [[390, 844], [1280, 800]];

(async () => {
  let browser;
  let failures = 0;
  try {
    browser = await chromium.launch();
    for (const [w, h] of VIEWPORTS) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      await page.goto(url, { waitUntil: 'load', timeout: 20000 });

      const r = await page.evaluate(() => {
        const lum = (rgb) => {
          const c = rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255)
            .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
        };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

        // 1. self-links and dangling anchors
        const selfLinks = [];
        const dangling = [];
        for (const a of document.querySelectorAll('a[href^="#"]')) {
          const id = a.getAttribute('href').slice(1);
          if (!id) continue;
          const target = document.getElementById(id);
          if (!target) { dangling.push(a.textContent.trim() + ' -> #' + id); continue; }
          if (target.tagName === 'SECTION' && target.contains(a)) selfLinks.push(a.textContent.trim() + ' -> #' + id);
        }

        // 2. actions inside #book
        const book = document.getElementById('book');
        const actions = book ? [...book.querySelectorAll('a[href], button')] : [];
        const submit = book && book.querySelector('form[name="discovery-call"] button[type="submit"]');

        // 3. label consistency with the hero
        const heroCta = document.querySelector('.hero a.btn-primary');

        // 4/5. the "what happens next" note
        const noteId = submit && submit.getAttribute('aria-describedby');
        const note = noteId && document.getElementById(noteId);
        const noteText = note ? note.textContent.replace(/\s+/g, ' ').trim() : '';
        const box = note && note.getBoundingClientRect();
        const style = note && getComputedStyle(note);
        const bg = getComputedStyle(document.body).backgroundColor;

        return {
          selfLinks, dangling,
          actionCount: actions.length,
          actionLabels: actions.map(e => e.textContent.trim()),
          submitLabel: submit ? submit.textContent.trim() : null,
          heroLabel: heroCta ? heroCta.textContent.trim() : null,
          noteFound: !!note,
          noteVisible: !!note && box.width > 0 && box.height > 0 && style.visibility !== 'hidden' && style.display !== 'none',
          noteText,
          contrast: note ? Math.round(ratio(style.color, bg) * 100) / 100 : 0,
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });

      const checks = [
        ['in-page links: none point at their own section', r.selfLinks.length === 0, r.selfLinks.join('; ')],
        ['in-page links: every target id exists', r.dangling.length === 0, r.dangling.join('; ')],
        ['#book has exactly one action (the form submit)', r.actionCount === 1 && r.submitLabel !== null, `${r.actionCount}: ${r.actionLabels.join(' | ')}`],
        ['submit label matches hero primary CTA', !!r.submitLabel && r.submitLabel === r.heroLabel, `submit="${r.submitLabel}" hero="${r.heroLabel}"`],
        ['"what happens next" note linked via aria-describedby and visible', r.noteFound && r.noteVisible, r.noteText || 'missing'],
        ['note discloses AI use', /\bAI\b/.test(r.noteText), r.noteText || 'missing'],
        ['note says a person checks/reads the reply', /\b(person|human|Chris)\b[^.]{0,60}\b(check|checks|review|reviews|reads)\b/i.test(r.noteText), r.noteText || 'missing'],
        ['note contrast >= 4.5:1', r.contrast >= 4.5, String(r.contrast)],
        ['no horizontal overflow', r.overflowX <= 0, `${r.overflowX}px`],
      ];

      console.log(`\n== ${url} @ ${w}x${h}`);
      for (const [name, ok, detail] of checks) {
        if (!ok) failures++;
        console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  [' + detail + ']'}`);
      }
      await page.close();
    }
  } catch (err) {
    console.error('ERROR: could not run against ' + url + ': ' + err.message.split('\n')[0]);
    if (browser) await browser.close();
    process.exit(2);
  }
  await browser.close();
  console.log(`\n${failures === 0 ? 'ALL PASS' : failures + ' check(s) failed'}`);
  process.exit(failures === 0 ? 0 : 1);
})();
