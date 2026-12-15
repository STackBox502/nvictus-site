# Cofounder report: smallest demo worth testing

Agent: Cofounder · Date: 2026-12-15 · Demo: local harness http://localhost:8787/ (sample data only)

## Tools reviewed (sources read 2026-12-15 via raw.githubusercontent.com; `gh api` was refused for both repos, so only the README/SKILL.md files were read)

- **Anthropic frontend-design** ([SKILL.md](https://raw.githubusercontent.com/anthropics/skills/main/skills/frontend-design/SKILL.md)) is a prompt-only design guide, not a tool. It covers subject-grounded aesthetics, a plan-then-critique process, a list of patterns that make a page look AI-generated, and copy rules. *Verified (read).* **Useful here only for copy review.** Its rule "A CTA says exactly what happens when it is used" is what pointed me to this improvement. It does nothing for capture, response or handoff. Its list of AI-generated tells fits this page: all-caps monospace labels and a "→" added to CTA text. That is a design question for the Design agent, not a reason to restyle the page.
- **Vercel agent-browser** ([README](https://raw.githubusercontent.com/vercel-labs/agent-browser/main/README.md)) is a Rust CLI and daemon that drives Chrome over CDP one shell command at a time. Each snapshot gives element refs (`@e1`) to act on, and it can also run as an MCP server. Apache-2.0. *Verified (read). Not installed, per instructions.* **Not needed for this demo.** Playwright is already installed and did everything in under 3 s per run. agent-browser would help only if an agent had to explore an unfamiliar site with no test script. It also needs `agent-browser install` to download Chrome for Testing, which is one more dependency for the owner. *Assessment.*

## Smallest demo worth testing

**Scope:** the existing page at 390×844 → fill the 4-field `discovery-call` form with one fake `[Cofounder]` lead → confirmation page → record in `/demo/inbox` with all fields intact. Nothing else: no CRM, no auto-reply, no calendar.
**Load-bearing assumption:** an owner who sees a complete lead record (name, email, phone, business) quickly enough will reply by hand, and that reply is what converts the lead. *Assumption.*
**If wrong:** if leads sit unread, or the owner can't tell where they land, a better page converts nobody. The demo would then need a notification step, which depends on tools we haven't asked about yet (see Questions). Also, the live site uses Netlify, not this harness. The live confirmation page and where notifications go are **unknown**. I could not check Netlify behavior from here.

## Measurements (observed in this session)

- **Time to phone-ready: 0 rounds.** The page already exists. It loaded at 390px in about 1.0 s with 0 px horizontal overflow and 0 JS errors. All form controls are 53–54 px tall and the inputs use 16 px text, so iOS won't zoom on focus. *Verified (Playwright).*
- **Time to verified handoff:** about 33 s from my start timestamp to the first verified inbox record. The script ran in 2.5 s from load to inbox check. **1 revision round:** the first run failed because `/usr/bin/time` isn't installed, which was a problem in my test setup, not the page. **0 page changes were needed for the handoff to work.** *Verified.*
- **Improvement:** 1 edit round. The test failed 7/9 on the current page and passed 9/9 on the patched copy on the first try. Total session time was about 2 min (19:18:17Z to 19:20:06Z). *Verified.*
- Fake leads I submitted to the shared inbox: `[Cofounder] Sample Lead mxp34i5q` and `[Cofounder] Test Lead mxp35uuk`. One more went to my scratch server's own inbox.

## One improvement: make the booking section say what actually happens

**What:** remove the "— or book directly — / Pick a Time on the Calendar" button. It links to `#book`, the section the visitor is already in, so it promises a calendar that doesn't exist. Replace it with a TODO to bring back a real scheduling link once one exists. Add one visible line under the submit button, linked to it with `aria-describedby`: *"What happens next: we reply by email to set a time for your call. Your details are used only to answer this request."*
**Why:** this is the Convert step. A visitor who taps "Pick a Time" sees nothing happen and may think the site is broken. A visitor who submits doesn't know whether a call is booked or how they'll hear back. The new line matches the harness confirmation ("will reply to <email> to set up your 20-minute call"). It adds no pressure and makes no new claims.
**Diff:** `agent-reports/patches/cofounder.diff` (+13/−5; `git apply --check` passes against the current `index.html`).
**Test:** `agent-reports/tests/cofounder.test.js`. Run with `NODE_PATH=$(npm root -g) node agent-reports/tests/cofounder.test.js [baseUrl]`. It runs 9 checks: overflow, JS errors, form present, tap targets, input font size, the "what happens next" note, no fake calendar anchor, 200 confirmation, and the inbox record.
**Before (current page, :8787): FAIL 7/9, exit 1.** The note and the fake calendar anchor checks fail. **After (patched copy, served by me on :8790 and then stopped): PASS 9/9, exit 0.** *Verified.* The patched page at 390px was also checked by screenshot.
Not changed: the submit button text "Book a Free 20-Minute Call" appears in 4 places. The form sends a *request*, so "Book" overpromises a little, but renaming it everywhere is a copy decision for the owner (see Questions).

## Owner runbook (no code)

1. Open your site on your phone and scroll to "Twenty minutes. Zero pressure."
2. Fill the form with a made-up test lead: name "TEST – your initials", an email address you control, and a 555 phone number.
3. Tap the button. You should see a "thanks" page that names the email you typed.
4. Open the place your form submissions arrive (on Netlify: Site → Forms → `discovery-call`, or the notification email if you've turned it on). Check that all 4 fields are there.
5. Reply to the test email the way you'd reply to a real lead. Note how many minutes passed since step 3.
6. If AI drafted that reply, say so in the message. A short line like "drafted with AI help, reviewed by Chris" is enough.
7. Delete the test submission so it doesn't count as a lead.
8. Repeat after any change to the page or the form.

## Verified / Unknown

**Verified:** the page is phone-ready at 390px. The local form-to-inbox handoff keeps all 4 fields. The calendar button is a dead anchor on the current page. The patch fixes both failing checks and applies cleanly.
**Unknown:** how Netlify behaves live (success page, notifications, spam filtering; docs.netlify.com was not reachable from here). How fast Chris actually replies, and through which channel. Whether a real scheduling URL exists. Whether removing the calendar button changes conversion; there is no traffic data. How the page renders on a real iOS or Android device (only emulated Chromium was tested).

## Questions for the owner

1. Which tools do you already use for email, calendar and contacts or CRM? I'm not recommending a connector until you answer.
2. Where do you want to be told about a new lead (email, text, something else), and how fast do you realistically reply?
3. Is "we reply by email" true? Can you stand behind "your details are used only to answer this request"? Both are marked `TODO(confirm)` in the patch.
4. Do you have a real booking link? If not, do you want one, or is reply-by-email the process?
5. Should "Book a Free 20-Minute Call" become "Request a free 20-minute call" across all 4 places?
