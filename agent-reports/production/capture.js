// Draft phone-first capture: page -> scroll to form -> fill -> submit -> confirmation -> inbox record.
// Sample data only. Output: <out>/raw/*.webm + <out>/kf-*.png + <out>/timeline.json
const { chromium, devices } = require('playwright');
const fs = require('fs');
const BASE = process.argv[2] || 'http://localhost:8787/';
const OUT = process.argv[3] || './capture';
fs.mkdirSync(OUT + '/raw', { recursive: true });
const stamp = Date.now().toString(36);
const LEAD = {
  name: `[Production] Sample Lead ${stamp}`,
  email: `production.sample+${stamp}@example.com`,
  phone: '(502) 555-0199',
  business: 'HVAC, 6 techs (sample)',
};
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    ...devices['iPhone 13'],
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    recordVideo: { dir: OUT + '/raw', size: { width: 390, height: 844 } },
  });
  const page = await ctx.newPage();
  const t0 = Date.now();
  const marks = [];
  const mark = async (id, desc) => {
    marks.push({ id, desc, t: +((Date.now() - t0) / 1000).toFixed(2) });
    await page.screenshot({ path: `${OUT}/kf-${id}.png` });
  };
  // Draft lower-third caption + tap indicator, injected for the capture only (not part of the site).
  const overlay = async (text) => page.evaluate((text) => {
    let c = document.getElementById('__cap');
    if (!c) {
      c = document.createElement('div'); c.id = '__cap';
      c.style.cssText = 'position:fixed;left:12px;right:12px;bottom:18px;z-index:99999;padding:10px 14px;border-radius:12px;' +
        'background:rgba(0,0,0,.78);color:#fff;font:600 15px/1.3 system-ui;text-align:center;pointer-events:none;border:1px solid rgba(201,168,76,.6)';
      document.documentElement.appendChild(c);
    }
    c.textContent = text;
  }, text);
  const tapWithDot = async (sel) => {
    const box = await page.locator(sel).boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.evaluate(([x, y]) => {
      const d = document.createElement('div');
      d.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;` +
        'background:rgba(255,255,255,.35);border:2px solid #fff;z-index:99999;pointer-events:none;transition:opacity .5s';
      document.documentElement.appendChild(d); setTimeout(() => d.style.opacity = '0', 450); setTimeout(() => d.remove(), 1000);
    }, [x, y]);
    await page.waitForTimeout(250);
    await page.touchscreen.tap(x, y);
  };

  // SHOT 1 — branded page, hero
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await overlay('1 · Capture — a sample lead lands on the page');
  await page.waitForTimeout(1000); await mark('01-hero', 'Hero on phone, CTA visible');
  await page.waitForTimeout(2000);

  // SHOT 2 — tap hero CTA (it scrolls to #book), settle on the form
  await tapWithDot('.hero-ctas .btn-primary');
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const f = document.querySelector('form[name=discovery-call]');
    window.scrollTo({ top: f.getBoundingClientRect().top + scrollY - 110, behavior: 'smooth' });
  });
  await page.waitForTimeout(1300);
  await overlay('2 · Tap “Book a Free 20-Minute Call”');
  await mark('02-form', 'Form in view after CTA tap');

  // SHOT 3 — fill with sample data (typing, so the keyboard-type moment reads)
  await overlay('3 · Fill in sample details (fake data)');
  for (const k of ['name', 'email', 'phone', 'business']) {
    await tapWithDot('#' + k);
    await page.keyboard.type(LEAD[k], { delay: 28 });
    await page.waitForTimeout(150);
  }
  await page.locator('form[name=discovery-call] button[type=submit]').scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);
  await mark('03-filled', 'All four fields filled');

  // SHOT 4 — submit -> confirmation (Respond)
  await overlay('4 · Submit');
  await Promise.all([page.waitForNavigation(), tapWithDot('form[name=discovery-call] button[type=submit]')]);
  await overlay('5 · Respond — instant confirmation');
  await page.waitForTimeout(700); await mark('04-confirmation', 'Confirmation page');
  await page.waitForTimeout(3000);

  // SHOT 5 — verify the record in the local test inbox (stand-in for the owner's real CRM/inbox)
  await page.goto(new URL('/demo/inbox', BASE).href, { waitUntil: 'load' });
  await page.evaluate((email) => {
    const pre = document.querySelector('pre') || document.body;
    const rows = JSON.parse(pre.textContent);
    const mine = rows.filter(r => r.email === email);
    document.body.innerHTML = '';
    const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width,initial-scale=1';
    document.head.appendChild(m);
    const h = document.createElement('div');
    h.style.cssText = 'font:700 17px system-ui;padding:16px 14px 6px';
    h.textContent = `Local test inbox — ${rows.length} records (filtered to this lead)`;
    const p = document.createElement('pre');
    p.style.cssText = 'margin:8px 12px;padding:12px;font:14px/1.5 ui-monospace,monospace;white-space:pre-wrap;word-break:break-all;background:#fffbe6;border:2px solid #c9a84c;border-radius:10px';
    p.textContent = JSON.stringify(mine, null, 2);
    document.body.append(h, p);
  }, LEAD.email);
  await overlay('6 · Convert — record is in the test inbox');
  await page.waitForTimeout(700); await mark('05-inbox', 'Inbox record for this lead');
  await page.waitForTimeout(3800);
  marks.push({ id: 'end', t: +((Date.now() - t0) / 1000).toFixed(2) });
  const video = page.video();
  await ctx.close();
  const vpath = await video.path();
  fs.writeFileSync(OUT + '/timeline.json', JSON.stringify({ lead: LEAD, video: vpath, marks }, null, 2));
  console.log(JSON.stringify({ lead: LEAD, video: vpath, marks }, null, 2));
  await browser.close();
})();
