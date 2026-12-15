// Proves each installed design/verification tool actually runs.
// Usage (from this folder):  npm run check  [-- http://localhost:8787/]
// Start the local demo first in another terminal:  npm run demo
// Uses sample data only. Writes evidence to ./evidence/.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const url = process.argv[2] || 'http://localhost:8787/';
const out = path.join(here, 'evidence');
mkdirSync(out, { recursive: true });

// Use your own Chromium if Playwright's download isn't there (set CHROME_PATH to override).
const fallbackChrome = process.env.CHROME_PATH || '/opt/pw-browsers/chromium';
const results = [];
const record = (tool, ok, detail) => { results.push({ tool, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${tool} — ${detail}`); };
const step = async (tool, fn) => { try { record(tool, true, await fn()); } catch (e) { record(tool, false, String(e.message || e).split('\n')[0]); } };

const { chromium } = require('playwright');
async function launch() {
  try { return await chromium.launch(); }
  catch { if (existsSync(fallbackChrome)) return chromium.launch({ executablePath: fallbackChrome }); throw new Error('No browser: run `npm run browser:install`'); }
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

await step('Playwright', async () => {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(out, '1-phone-hero.png') });
  return `loaded ${url} at 390x844, screenshot evidence/1-phone-hero.png`;
});

await step('Sample inquiry → test inbox', async () => {
  const tag = `[Check] Sample Lead ${Date.now().toString(36)}`;
  await page.locator('#book').scrollIntoViewIfNeeded();
  await page.fill('#name', tag);
  await page.fill('#email', 'check.sample@example.com');
  await page.fill('#business', 'Sample HVAC shop');
  await page.locator('#book').screenshot({ path: path.join(out, '2-phone-form-filled.png') });
  await Promise.all([page.waitForNavigation(), page.click('.discovery-form button[type=submit]')]);
  await page.screenshot({ path: path.join(out, '3-phone-response.png') });
  const inbox = await (await fetch(new URL('/demo/inbox', url))).json();
  const hit = inbox.filter(r => r.name === tag);
  if (hit.length !== 1) throw new Error(`expected 1 inbox record for ${tag}, found ${hit.length}`);
  writeFileSync(path.join(out, '4-inbox-record.json'), JSON.stringify(hit[0], null, 2));
  return `"${tag}" reached the inbox once; evidence/4-inbox-record.json`;
});

await step('axe-core', async () => {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(2500); // let fade-ins finish or axe reports false contrast failures
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') });
  const r = await page.evaluate(() => window.axe.run());
  writeFileSync(path.join(out, 'axe.json'), JSON.stringify(r.violations, null, 2));
  return `${r.violations.length} rule violation(s): ${r.violations.map(v => `${v.id} (${v.impact}, ${v.nodes.length})`).join(', ') || 'none'}`;
});
await browser.close();

await step('agent-browser', () => {
  const ab = (...a) => execFileSync(path.join(here, 'node_modules/.bin/agent-browser'), a, { encoding: 'utf8', env: { ...process.env, ...(existsSync(fallbackChrome) && !process.env.AGENT_BROWSER_EXECUTABLE_PATH ? { AGENT_BROWSER_EXECUTABLE_PATH: fallbackChrome } : {}) } });
  ab('open', url);
  const snap = ab('snapshot', '-i');
  ab('close');
  const n = (snap.match(/ref=e\d+/g) || []).length;
  if (!/button "Request a Free 20-Minute Call"/.test(snap)) throw new Error('form submit button not in snapshot');
  return `opened page, snapshot lists ${n} interactive refs incl. the form button`;
});

await step('Leonardo (contrast)', async () => {
  const { contrast } = await import('@adobe/leonardo-contrast-colors');
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const r = Math.abs(contrast(hex('#6B6B6B'), hex('#0A0A0A')));
  return `#6B6B6B on #0A0A0A = ${r.toFixed(2)}:1 (${r >= 4.5 ? 'passes' : 'fails'} WCAG AA body text)`;
});

await step('Lucide (icons)', () => {
  const svg = readFileSync(require.resolve('lucide-static/icons/calendar-check.svg'), 'utf8');
  return `calendar-check.svg available (${svg.length} bytes)`;
});

await step('UI UX Pro Max (skill data)', () => {
  const skill = path.join(here, '..', '.claude', 'skills', 'ui-ux-pro-max');
  const o = execFileSync('python3', [path.join(skill, 'scripts', 'search.py'), 'form error feedback', '--domain', 'ux'], { cwd: skill, encoding: 'utf8' });
  writeFileSync(path.join(out, 'uipro-form-rules.txt'), o);
  return `search ran; ${o.split('\n').length} lines → evidence/uipro-form-rules.txt`;
});

writeFileSync(path.join(out, 'results.json'), JSON.stringify({ url, at: new Date().toISOString(), results }, null, 2));
const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed. Evidence in tools/evidence/`);
process.exit(failed ? 1 : 0);
