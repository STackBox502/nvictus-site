# Growth Analyst — discovery-call form (Capture → Respond → Convert, Capture step)

Date: 2026-12-15. Role: Growth Analyst. Scope: the `discovery-call` form in `index.html` (line 1169), exercised against the local demo harness (`demo/server.py`, http://localhost:8787/) with fake `[Growth]` leads only. No live customer data was read. The JLO Home Solutions quote on the page was not touched or reused.

Re-run everything here:

```bash
node agent-reports/tests/growth.spec.js                       # current site; the [improvement] check is expected to FAIL
node agent-reports/tests/growth.spec.js --core-only           # current site; core checks only
node agent-reports/tests/growth.spec.js http://localhost:8794/ --axe /path/to/axe.min.js   # patched copy + axe
```

Plain node plus the preinstalled `playwright`, Chromium only. The script exits 1 if any check fails. axe runs only when you pass `--axe` or set `AXE_CORE_PATH`, because axe-core is not installed in the repo.

---

## Test results

Final run on the current site: run id `mxp3ayi7x91d`, base http://localhost:8787/, **24 pass, 2 fail, 8 info, exit 1**. Both failures are the `[improvement]` check, which is the acceptance test for the patch and fails on purpose. With `--core-only` the result is **22 pass, 0 fail**.

| Check | Mobile 390×844 (touch, isMobile) | Desktop 1280×800 | Evidence |
|---|---|---|---|
| Page loads | PASS | PASS | HTTP 200 on `/?utm_source=growthtest&utm_medium=qa&utm_campaign=run-…` |
| Form is wired for Netlify | PASS | PASS | `method=POST`, `netlify` attribute present, hidden `form-name=discovery-call` |
| Hero CTA reaches the form | PASS (tap) | PASS (click) | `#book`. Smooth scroll settles in about 2.0s. After it settles, the Name field sits at y=509–562 of 844 on mobile and y=577–630 of 800 on desktop |
| Form fully visible after the CTA | PASS | PASS | Opacity reaches 1 once the scroll ends (class `reveal visible`). My first version read opacity in the middle of the scroll and got 0 or 0.09. That was a timing mistake in my test, not a bug in the page, and the test now waits for scrollY to stop changing |
| Submit button visible without scrolling after the CTA | INFO | INFO | Not visible. The button's bottom edge is at 931 of 844 (mobile) and 1000 of 800 (desktop), so the visitor has to scroll once more |
| All 4 fields have programmatic labels; name and email required | PASS | PASS | `getByLabel` resolves each label to exactly one input. name[text, required, autocomplete=name], email[email, required, autocomplete=email], phone[tel, autocomplete=tel], business[text, no autocomplete] |
| Touch targets ≥44px; input font ≥16px | PASS | PASS | Every control is 53px tall and every input uses a 16px font, so iOS will not zoom on focus |
| Empty submit is blocked | PASS | PASS | 0 POST requests, URL unchanged, focus moves to `#name`, browser message "Please fill out this field." |
| Malformed email is blocked | PASS | PASS | 0 POSTs. `not-an-email` gets the "missing an '@'" message |
| Valid submit shows a confirmation page | PASS | PASS | HTTP 200, page title "Got it — you're on the list", page repeats the name and email |
| **Exactly one matching record in the inbox, all fields intact** | PASS | PASS | Matched on unique email `growth+mobile-mxp3ayi7x91d@example.com` / `growth+desktop-…`. records=1, `form=discovery-call`, name, email, phone and business match byte-for-byte, including `O'Neil & Sons` |
| Blocked attempts left nothing in the inbox | PASS | PASS | 0 records named `[Growth] invalid-<run>-<width>` |
| [improvement] UTM tags and landing page stored as form fields | **FAIL** | **FAIL** | `utm fields={}`. The current form does not capture where the visitor came from |
| Third-party requests (analytics check) | INFO | INFO | Only `fonts.googleapis.com` and `fonts.gstatic.com`. No analytics or tag requests |
| axe: no critical/serious violations in the `#book` section | PASS | PASS | No violations in the form section. Manual-review items are listed below |

Also verified by reading the code:
- **There is no analytics on the page.** `grep` finds no gtag, GTM, Plausible, Umami, Clarity or similar script, and the network log above shows only Google Fonts.
- **There is no honeypot and no reCAPTCHA.** The form has no `netlify-honeypot` or `data-netlify-recaptcha`. Netlify's own Akismet filter still applies in production (see the destination section).
- **There is no `action=`.** In production, Netlify will show its generic success page, so the site has no page of its own where a conversion can be counted.
- **"Pick a Time on the Calendar" points at `#book`,** which is the form itself. The form is the only way to get in touch today.

Not tested: real iOS Safari or WebKit (only Chromium mobile emulation was run), real slow networks, and screen readers.

## Destination check

| Destination | Status | Evidence |
|---|---|---|
| Local demo inbox (`demo/inbox.jsonl` via `GET /demo/inbox`), standing in for Netlify Forms | **Verified** | One record per width from each run, matched on unique email, all four fields intact. Final current-site run is `mxp3ayi7x91d`. I ran the test against the shared inbox 4 times in all, at 2 records per run, so it now holds 8 `[Growth]` records (count checked with `GET /demo/inbox`). All are fake and use example.com |
| Patched copy inbox (my own server on :8794, `…/scratchpad/growth/site/demo/inbox.jsonl`) | **Verified** | Run `mxp3bcbq7ebk`: both records include `utm_source=growthtest`, `utm_medium=qa`, `utm_campaign=run-mxp3bcbq7ebk`, `landing_page=/` |
| Netlify Forms dashboard (production) | **Unverified** | Not reachable from here. Still unknown: whether form detection is enabled for the site (Netlify requires it to be turned on in the UI, per https://docs.netlify.com/manage/forms/setup/, read 2026-12-15), whether a deploy has registered `discovery-call`, and whether real submissions arrive under Verified or Spam |
| Netlify email notification to Chris | **Unverified** | It is unknown whether a notification exists, which address it goes to, and whether it lands in the inbox or the spam folder. This is the "Respond" step, and Chris should check it himself with one real test submission |
| Spam handling in production | Reported in docs, not observed | Netlify says all submissions are filtered with Akismet, and that a honeypot or reCAPTCHA is extra and optional (https://docs.netlify.com/manage/forms/spam-filters/, read 2026-12-15). This form has neither extra |

One thing to know about the local harness: the demo server records the POST URL as `path`, and that URL happens to include the landing query string (for example `/?utm_source=…`). It is not known whether Netlify keeps the POST URL with each submission. That is why the improvement stores attribution as **explicit form fields**, which Netlify stores like any other named field.

## axe results

axe-core 4.14.1, injected into the page with `page.addScriptTag`. Tags scanned: wcag2a, wcag2aa, wcag21a, wcag21aa, wcag22aa, best-practice. Before scanning, the test scrolls through the whole page so every `.reveal` element finishes fading in. The results were the same at both widths, and the same on the current and patched pages.

| Impact | Rule | Nodes | Where |
|---|---|---|---|
| serious | color-contrast | 5 | `--gray-dim` text (#6b6b6b on #0a0a0a, ratio 3.71:1, needs 4.5:1): the `<small>` in the tier price ("/month"), the two `.quote-card cite` lines, and footer lines 2 and 3 |
| critical / moderate / minor | none | – | – |

**Form section:** 0 violations. axe marked 13 form nodes as *incomplete*, meaning they need a person to check them:
- The 4 labels: axe could not work out their background because the section has a background image.
- The 4 inputs: they had no value when scanned.

The labels use the same `--gray-dim` color at 11px. That is the color that fails at 3.71:1 elsewhere on the page, so **the labels are likely failing contrast too.** Treat this as unconfirmed until someone checks it by hand. It belongs to the design and accessibility owner. My patch does not change it.

## Measurement spec — qualified inquiries per eligible visit

Every number in this section is an **ASSUMPTION** until there is real data. No industry benchmark is cited, on purpose: I found none I could verify that applies to a one-page AI-consulting site.

### Definitions

**Eligible visit.** One session that loads the production landing page (`/` on the production domain) during the reporting window, **excluding**:
1. Known bots and crawlers, using the analytics tool's bot filter plus user-agent rules.
2. Internal traffic: Chris's own devices and IPs, the six review agents, and any visit marked internal (for example `?internal=1`, which sets a flag that the analytics tool excludes).
3. Non-production hosts: `localhost`, `deploy-preview-*`, `*.netlify.app` branch URLs.
4. Sessions that last under 1 second with no scroll and no interaction (assumption; this is an "engaged" filter Chris can switch off).

**Geography is not filtered by default.** The page says "Louisville, KY — and nationwide", so Louisville metro is reported as a *segment*, not used as a filter. Chris needs to confirm this (owner question 3).

**Inquiry.** A `discovery-call` submission that Netlify lists as *Verified* (not Spam). Then:
- Remove test and fake records: names starting `[Growth]`, `[`-prefixed agent tags, or `Sample Lead`, and emails at `@example.com`.
- Remove duplicates: the same email within 30 days counts once (assumption).
- When a calendar booking link exists, a booking counts as an inquiry too, de-duplicated against form submissions by email.

**Qualified inquiry.** An inquiry that Chris marks **Q** within 2 business days of receiving it (assumption). Proposed criteria, all for Chris to confirm:
1. **Real contact:** the email doesn't bounce or the phone connects, and the person answers at least one reply.
2. **Decision-maker:** the owner, or someone who can approve spend, at an operating business. Not a job seeker, vendor, agency pitch or student.
3. **In scope:** a small service business of the kind the page targets (HVAC, barbershop, real estate and similar), with a process that could plausibly be automated.
4. **Serviceable:** within whatever service area Chris confirms, and able to afford at least the audit tier (how to judge that is Chris's call).

Each record gets one label: Q, NQ-contact, NQ-fit, NQ-spam or NQ-duplicate. Today the form captures name, email, phone and a free-text business only. That means criteria 2–4 **cannot be judged from the form alone**, and Chris will have to qualify each inquiry by hand.

### Formula

```
QIR (qualified inquiry rate) = qualified inquiries received in window / eligible visits in window
```

This is a ratio of two totals for the same window. It is not a per-visitor join, because analytics sessions cannot be linked to form records without a shared ID. Report it with a 95% Wilson interval, not as a single number.

Diagnostic rates to report alongside it:
- inquiry rate = inquiries / eligible visits
- qualification rate = qualified / inquiries
- CTA click rate and form-start rate, once events exist

Segment all of these by `utm_source` / `utm_medium` / referrer once the patch is live. The form fields carry the segment on the inquiry side, and analytics carries it on the visit side.

### Instrumentation needed (tool not chosen; the owner's existing tools come first)

| Need | Without any analytics tool | With an analytics tool |
|---|---|---|
| Attribution on each inquiry | **This patch:** hidden `utm_*`, `landing_page` and `referrer` fields, stored in Netlify with the submission | Same |
| Eligible-visit denominator | Not possible; this is the gap | Sessions with filters 1–4 above |
| Conversion event on the site's own domain | Not possible while there is no `action=`, because Netlify's generic success page is used | Add `action="/thanks/"` and a thanks page that fires `inquiry_submitted` (not in this patch) |
| Funnel events | – | `cta_click` (with location: nav, hero or tier), `form_start` (first focus), `form_invalid` (which field), `inquiry_submitted` |
| Qualification label | Whatever Chris already uses to track leads: a spreadsheet, CRM or email labels | Same. Join on email |

Possible analytics tools, **to be decided only after Chris answers owner question 1**: whatever he already has (for example Google Analytics, or any add-on on his Netlify plan); a cookieless option such as Plausible, Fathom, Umami or Cloudflare Web Analytics; or Netlify's own add-on. I have not checked the current features, prices or bot-filtering behavior of any of these, so check them before choosing. Cookie consent requirements depend on the tool chosen.

### Minimum sample before reading the number (assumption)

Don't read QIR until **both** of these are true: at least **500 eligible visits** and at least **10 inquiries**, with a minimum window of **4 weeks**. Example arithmetic using made-up numbers, not data:

| Hypothetical result | 95% Wilson interval |
|---|---|
| 5 qualified / 250 visits (2%) | 0.86% – 4.60% |
| 10 / 500 (2%) | 1.09% – 3.64% |
| 20 / 1,000 (2%) | 1.30% – 3.07% |

To detect a change from 2% to 3% with 80% power (α=0.05, two-sided) takes about **3,826 eligible visits per period**. Going from 1% to 2% takes about 2,319. A small local-service site may take months to reach those numbers, so **A/B testing is probably not practical**. Use before/after periods with intervals, plus Chris reading every inquiry himself.

### Decision thresholds (all ASSUMPTIONS; reset them after the first full window)

- **Baseline:** the first window that meets the minimum sample sets the baseline QIR. Make no change decisions before that.
- **Keep or revert a page change:** keep it if the new period's QIR interval lies entirely above the baseline point estimate. Revert it if the interval lies entirely below. Otherwise call it inconclusive and keep collecting.
- **Qualification problem:** if qualification rate is under 50% over 10 or more inquiries, and most NQs are NQ-fit, add one qualifying question (for example a business-type or team-size dropdown) and then re-measure inquiry rate to see what that costs.
- **Spam problem:** if more than 20% of Netlify Verified submissions turn out to be NQ-spam, add the Netlify honeypot (`netlify-honeypot="bot-field"`).
- **Response:** track time from submission to first reply alongside QIR. No target is set until Chris says what he actually commits to (other agents' patches carry TODOs on that copy).

### Owner questions (ask before recommending any connector or tool)

1. **Which tools do you already use** for analytics, leads, email and calendar? For example Google Analytics or Search Console, Google Business Profile, a CRM or spreadsheet, Gmail or Outlook, Calendly or Cal.com, and which Netlify plan.
2. Is Netlify form detection on, and is there a submission notification set up? To which address? Will you send one real test submission and tell us whether it reached your inbox?
3. Service area: Louisville metro only, Kentucky, or really nationwide?
4. Confirm or edit the qualification criteria (decision-maker, in-scope business types, minimum fit).
5. Where should you record Q/NQ, and how quickly will you label each inquiry?
6. Do you plan to run paid or social campaigns? If so, use UTM-tagged links so the new fields fill in.

## Tools reviewed (blunt)

READMEs were read from GitHub on 2026-12-15 (`raw.githubusercontent.com/<repo>/HEAD/README.md`).

- **Playwright** (microsoft/playwright): this is what did the work. The `playwright` library (1.63.0, preinstalled) with a plain node script was enough. Mobile emulation (`isMobile`, `hasTouch`, `tap()`), request listening (to prove an empty submit sends zero POSTs) and `getByLabel` were the three features that mattered. The README pushes Playwright Test, the CLI and MCP. None of them were needed here, and adding the test runner would mean adding a package.json and a dependency to a single-file site. Limitation: only Chromium was run, so the "mobile" result is emulated Chromium, not iOS Safari.
- **axe-core** (dequelabs/axe-core): useful and cheap. Inject `axe.min.js` and call `axe.run()`. Two practical lessons:
  1. On a page with scroll-reveal fades, you must finish the reveal before scanning. My first scan reported a false contrast failure on the submit button because it was caught mid-fade.
  2. axe returns "incomplete" for text over background images, and that is exactly where the form labels sit. Its own README says it finds "on average 57% of WCAG issues automatically", so a pass is not a sign-off.
- **Agent Browser** (vercel-labs/agent-browser): **not installed, per instructions**, and not needed. It is a Rust CLI that lets an agent drive a browser through accessibility-tree snapshots and `@e1` refs. That suits exploratory agent sessions. It does not suit a repeatable test that has to exit non-zero in CI, which Playwright already does. Install also downloads Chrome for Testing. I would only reconsider it for exploratory checks done by an agent.

## One improvement — capture attribution on every inquiry

**Problem.** Every inquiry arrives without any record of where the visitor came from. Even after analytics is added, Chris could not tell which channel produces *qualified* inquiries, because the qualification label lives on the inquiry and the source lives in analytics.

**Change** (`agent-reports/patches/growth.diff`, which applies cleanly to the current `index.html`; `git apply --check` passes):
- Adds 5 hidden inputs to the form: `utm_source`, `utm_medium`, `utm_campaign`, `landing_page`, `referrer`. They sit in the static HTML, so Netlify's deploy-time form detection registers them.
- Adds about 25 lines of inline JS that fill them from the first landing URL of the session. It saves them in `sessionStorage`, so they survive reloads within the same session. The referrer is reduced to its **hostname only**, and `landing_page` is the **path only**, so no query-string data (which could include an email address from a newsletter link) is stored.
- No cookies, no third-party script, and nothing is chosen for the owner. It works with or without whatever analytics tool Chris picks.

**Before and after (same test, same checks):**

| | Current (:8787) | Patched copy (:8794) |
|---|---|---|
| Overall | 24 pass / **2 fail** / exit 1 | **26 pass / 0 fail** / exit 0 |
| `[improvement]` mobile | FAIL `utm fields={}` | PASS `{"utm_source":"growthtest","utm_medium":"qa","utm_campaign":"run-mxp3bcbq7ebk"}`, `landing_page="/"` |
| `[improvement]` desktop | FAIL | PASS (same) |
| Core form checks, axe in the form section | all pass | all pass (no regression) |

Extra probe on the patched copy:
- A visit with no UTM tags and a Google search referrer produced `utm_*=""`, `landing_page="/"`, `referrer="www.google.com"`.
- A second landing in the same session with `?utm_source=later` kept the first-touch value (empty) instead of overwriting it.

**Works with other agents' patches:** `growth.diff` stacks cleanly (using `patch`, offsets only) on top of each of `audience.diff`, `cofounder.diff`, `creative.diff` and `script.diff` individually. I did not test all of them stacked together. The test matches labels by prefix, so `script.diff`'s "Phone (optional)" relabel will not break it.

**Not done, and the next candidates:** `action="/thanks/"` with a thanks page (needed for an on-domain conversion event), and the Netlify honeypot. Each needs owner input first: questions 1 and 2 above.

## Verified / Unknown

**Verified (locally, with fake data):**
- The form is reachable from the hero CTA at both widths, all fields are labelled, controls are touch-sized, and there is no iOS zoom.
- Required-field and email validation block submission, and nothing reaches the inbox.
- One valid sample lead per width reaches the local inbox exactly once with all fields intact, and the confirmation page shows.
- There is no analytics on the page. There is no honeypot and no custom success page.
- axe finds no violations in the form section. Page-wide, it finds one serious contrast rule (5 nodes).
- The patch captures UTM tags, landing path and referrer hostname, with no regression in the other checks.

**Unknown:**
- Whether production Netlify form detection is enabled and the form is registered.
- Whether submissions land in Verified or Spam, and whether Chris's notification email arrives (and where).
- Whether Netlify keeps hidden-field values exactly as the local harness does. This is expected from the docs but not observed.
- Real iOS Safari behavior.
- Whether the form labels' contrast passes over the background image (needs a manual check).
- Real traffic volume, and therefore whether the sample thresholds are ever reached.
- Every threshold in the measurement spec. All are assumptions.
- Chris's existing tools and service area.

Files:
- `/home/user/nvictus-site/agent-reports/growth.md`
- `/home/user/nvictus-site/agent-reports/tests/growth.spec.js`
- `/home/user/nvictus-site/agent-reports/patches/growth.diff`
- Raw run output: `/tmp/claude-0/s/244752116253/scratchpad/growth/current.txt`, `/tmp/claude-0/s/244752116253/scratchpad/growth/patched.txt`, and the matching `.json` files
