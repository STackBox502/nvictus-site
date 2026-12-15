# Production Director: phone-first demo (Capture → Respond → Convert)

Labels: **[V]** verified (I ran it here) · **[R]** reported (from a README or someone else's statement, not checked by me) · **[E]** estimate · **[A]** assumption.

Test rig: Playwright 1.x + Chromium, using the `devices['iPhone 13']` profile (mobile UA, touch, DPR 2–3) at a **390×844** CSS-px viewport, against the harness at `http://localhost:8787/`. WebKit is **not installed** here, so **real iOS Safari was not tested** [V].

---

## 1. Shot plan

| | |
|---|---|
| **Subject** | One made-up lead: `[Production] Sample Lead <id>`, `production.sample+<id>@example.com`, `(502) 555-0199` (555-01xx is a fictional range), "HVAC, 6 techs (sample)". No real people, no faces. |
| **Environment** | The branded NVICTUS page, plus the **local test inbox** (`/demo/inbox`). The inbox is only a stand-in. **Open question:** the real destination (email, CRM, calendar, SMS) depends on the tools Chris and his clients already use. Ask first, then choose the connector. None is assumed here. |
| **Camera** | Phone-sized screen capture, 390×844 CSS px portrait, no device frame. Draft is a headless recording. Final cut: record on a real phone with iOS/Android screen recording, so the OS keyboards (email `@`, tel keypad) show. Headless capture can't render them [V]. |
| **Sequence** | **Submit → see the response → verify the record.** |

### Shot list (target ≤ 30 s; the draft runs 22.7 s [V])

| # | Draft timing | Shot | On-screen caption (draft overlay) | Purpose |
|---|---|---|---|---|
| 1 | 0:00–0:03 | Hero, held: headline plus the gold "Book a Free 20-Minute Call" button | "1 · Capture — a sample lead lands on the page" | Brand and promise |
| 2 | 0:03–0:07 | Tap the hero CTA (tap ring shown), and the page lands on the form | "2 · Tap 'Book a Free 20-Minute Call'" | One tap to the form |
| 3 | 0:07–0:13 | Type name, email, phone, business at a readable speed | "3 · Fill in sample details (fake data)" | Short form, phone keyboards |
| 4 | 0:13–0:14 | Tap Submit | "4 · Submit" | The action |
| 5 | 0:14–0:18 | Confirmation: "Got it — you're on the list. Thanks, [name]…" | "5 · Respond — instant confirmation" | Respond |
| 6 | 0:18–0:23 | Test inbox showing this lead's JSON record: timestamp, form, name, email, phone, business | "6 · Convert — record is in the test inbox" | Verify the record |
| 7 (optional, final cut) | +3–4 s | Empty submit shows the inline red error under Name (needs the patch below) | "Mistakes get caught on the page" | Shows error handling; keeps the total ≤ 27 s [E] |

Production notes:
- The **Respond** beat uses the harness's plain white confirmation page [V], which is off-brand. In the final cut it should show whatever really reaches the lead: a branded thank-you page, an auto-reply email or text, or both. That depends on the owner's tools. *Open question.*
- On phone, page text scrolls through the 16 px strip above the floating nav pill (visible in `kf-02-form.png` and `kf-03-filled.png`) [V]. It's cosmetic, but it clutters the top of every form frame. Frame below the strip or crop it out.
- The record view (shot 6) is the real `/demo/inbox` JSON. For the capture only, it was re-rendered in the browser and filtered to this lead, because the shared inbox also holds other agents' sample records [V]. Nothing on disk was changed.
- If the final cut uses an AI avatar or AI voice-over, it **must be disclosed** on screen and in the post copy.

## 2. Draft capture (paths)

- Video: `agent-reports/production/draft-capture-phone.webm` (390×844, 25 fps, 22.7 s, ~1 MB) [V]
- Key frames: `agent-reports/production/keyframes/kf-01-hero.png`, `kf-02-form.png`, `kf-03-filled.png`, `kf-04-confirmation.png`, `kf-05-inbox.png` [V]
- Timeline and lead used: `agent-reports/production/timeline.json`. Re-runnable script: `agent-reports/production/capture.js` (`node agent-reports/production/capture.js [URL] [outdir]`)
- Error-state stills, before and after the patch: `agent-reports/production/error-states/*.png`
- The captions and tap ring are overlays added only for the capture. They are not part of the site.
- Side effect: 3 capture takes and 1 test run added 4 `[Production] …` records to the shared `demo/inbox.jsonl` [V]. I didn't delete them, because `demo/` is off-limits.

## 3. Tap targets (iPhone 13 profile, 390 px wide) [V]

Thresholds: **44×44** CSS px (WCAG 2.5.5 AAA / Apple HIG) and **24×24** (WCAG 2.2 2.5.8 AA).

| Area | Element | W × H (CSS px) | ≥44×44 | ≥24×24 |
|---|---|---|---|---|
| Nav | Logo "NVICTUS." | 75.1 × 44.0 | Pass (exactly 44 tall) | Pass |
| Nav | Menu toggle (☰) | 44.0 × 44.0 | Pass (no margin to spare) | Pass |
| Nav, menu open | Why AI / Services / How It Works / About / FAQ / Book a Free 20-Minute Call → (6 links) | 316.0 × 51.9 each | Pass | Pass |
| Nav | Desktop links + nav CTA | 0 × 0 (hidden under 900 px) | n/a on phone | n/a |
| Hero | "Book a Free 20-Minute Call" | 320.0 × 58.8 | Pass | Pass |
| Hero | "See Which Tier Fits You" | 320.0 × 58.8 | Pass | Pass |
| Form | Name / Email / Phone / Business inputs | 310.0 × 53.0 each | Pass | Pass |
| Form | Submit "Book a Free 20-Minute Call" | 310.0 × 54.0 | Pass | Pass |
| Form | "Pick a Time on the Calendar" | 273.9 × 58.8 | Pass | Pass |

**Failures: none (15 of 15 visible targets pass both thresholds).** Watch item: the toggle and logo sit at exactly 44 px. Any padding trim will push them below AAA. Not measured: desktop nav text links at 900 px and up, FAQ `<summary>` rows, and footer links (outside this brief).

## 4. Error-state findings (current page)

| Probe | What the phone user sees | Visible/announced? | Inbox |
|---|---|---|---|
| **Empty submit** (JS on) | Submit is blocked. Focus jumps to Name (in view). Chromium shows its native bubble "Please fill out this field." under Name [V] (`error-states/before-empty.png`). | The bubble is temporary browser UI and can't be styled. It covers the Email label. There is **no persistent on-page text**, no `aria-invalid`, and no `aria-describedby` [V]. Email being blank isn't mentioned until the next attempt [V]. Screen-reader announcement **unknown** (no VoiceOver/TalkBack run). | Unchanged (Δ0) [V] |
| **Bad email** `dana.sample` | Blocked. Focus moves to Email. Bubble reads "Please include an '@' in the email address…" [V] | Same limits as above [V] | Δ0 [V] |
| **Email without a domain dot** `dana@example` | **Accepted** by the browser (`checkValidity() === true`) [V]. The harness only checks for `@` (`demo/server.py`) [V], so it **would be stored** as a lead with an address that can't receive mail. I didn't submit it, to keep the shared inbox clean. | No error at all | Would add a bad record [V, from code] |
| **Whitespace-only name** `"   "` | Passes the browser's `required` check. Posts, and the user **leaves the branded page** for a plain white "Something's missing — Please go back and fill in: name." page [V] (`error-states/before-name-only-spaces.png`). "Back to the site" goes to the top of `/`, not to the form [V], so the user has to scroll back and retype. | Visible, but off-brand and outside the flow | Δ0 here (harness rejects it) [V]. On real Netlify Forms it would probably be accepted [A]. |
| **JS disabled**, empty or bad email | Same native blocking as with JS on: this validation is plain HTML [V] (`error-states/before-nojs-empty.png`) | Same as above | Δ0 [V] |
| Server guard (validation bypassed, empty POST) | HTTP 400, "Something's missing… fill in: name, email" [V] | n/a | Δ0 [V] |

**Input types and mobile keyboards** [V from DOM]: Name `type=text autocomplete=name`. Email `type=email autocomplete=email`. Phone `type=tel autocomplete=tel`. Business `type=text`, **no autocomplete** (`organization` would allow autofill; small follow-up). Inputs are 16 px, so iOS won't zoom on focus (CSS rule plus comment) [V]. The keyboards themselves (email `@` layout, tel keypad) come from these types according to platform docs [R]. They couldn't be seen in headless capture [V]. Phone and Business aren't marked optional in their labels; other agents' patches already address this.

## 5. Tools reviewed

| Tool | What it is | Verdict for this job |
|---|---|---|
| **Astryx** (`meta/astryx`) | **It exists.** The raw README loaded (HTTP 200, 9.6 KB) [V]. The GitHub API and github.com page returned 403 through this session's proxy, so stars, activity and age are **unverified**. The README describes Meta's open-source **design system**: React 19 + StyleX, 150+ components, themes, a CLI that writes an agent guide to `AGENTS.md`/`CLAUDE.md`, "Currently in Beta", MIT, `@astryxdesign/core` on npm [R]. Despite the name, it is not a 3D or animation tool. | **Skip.** This site is one static HTML file. Adopting a React 19 design system would mean a rewrite to fix a two-field form. At most, it's a pattern reference. Beta status adds risk. |
| **shadcn/ui** (`shadcn-ui/ui`) | README is short: "beautifully designed components… build your own component library", MIT. Docs are at ui.shadcn.com [R]. It's a set of copy-in React/Tailwind components [R]. | **Skip for this page.** No React, no Tailwind, no build step here. Its form-field-with-message pattern matches the inline-error approach in my patch [A], but nothing should be installed. |
| **Agent Browser** (`vercel-labs/agent-browser`) | Rust CLI that lets an agent drive a browser: `snapshot` gives an accessibility tree with `@e1` refs, plus `click`/`fill`, a `record` command, `a11y`, and an **iOS Simulator (Mobile Safari)** mode. Apache-2.0 [R]. | **Most relevant of the three, but not needed now.** Playwright (already installed) did everything here: video, tap targets, error states. Its iOS Simulator mode could close my biggest gap (real Mobile Safari). That needs macOS + Xcode [A]. Revisit then. Not installed, per the rules. |

## 6. One improvement: inline, persistent, linked error messages

**Change** (`agent-reports/patches/production.diff`, 53 added lines, 0 removed; applies cleanly to `index.html` [V with `git apply --check`]):
- Adds `<p class="field-error" id="name-error|email-error" hidden>` under Name and Email.
- A small script sets `form.noValidate = true` **only when JS runs**. Without JS the browser's native checks still apply (test E4 passes on both versions).
- On submit, the script trims name and email and checks them: name not blank, email shaped like `x@y.z`. For each bad field it shows plain-language text, sets `aria-invalid="true"` and `aria-describedby`, focuses the first bad field, and scrolls it to the center so the sticky nav doesn't cover it. Each error clears as soon as the field is fixed [V].
- Error color `#FF8A80` on the `#0A0A0A` background: **8.67:1** contrast [V, computed]. Invalid fields also get a red border and a focus ring.
- Messages: "Please enter your name." / "Please enter your email so we can reply." / "That email looks incomplete, e.g. you@yourbusiness.com".
- Overlap: the audience, cofounder, creative and script patches also insert CSS near line 770 and touch the form. Expect textual merge conflicts there. There's no conflict in what the changes do.

**Test:** `node agent-reports/tests/production.test.js [URL]` (default `http://localhost:8787/`, exits 1 on any failure). Checks: T1 tap targets ≥44, T2 input types and autocomplete, E1 empty submit gives a visible linked error, E2 bad email gives a visible linked error, E3 whitespace name stays on the page, E4 JS-off is still blocked, E* inbox unchanged by invalid attempts, H1 a valid lead produces the confirmation page and an inbox record.

| Run | Result |
|---|---|
| **Current** (`http://localhost:8787/`) | **5/8 pass, exit 1** [V]. Fails: E1 (`aria-invalid=null`, no visible text), E2 (same), E3 (navigated to "Something's missing") |
| **Patched copy** (served by me at `http://localhost:8793/` from a scratch copy plus the patch) | **8/8 pass, exit 0** [V]. E1 shows "Please enter your name." with focus on Name. E2 shows "That email looks incomplete…". E3 stays on the page with the error under Name. H1 still stores the record. |
| Extra check on patch | `dana@example` is now blocked inline. Fixing it clears the error [V]. |

Before/after stills: `agent-reports/production/error-states/before-empty.png` vs `after-empty.png`, `before-bad-email.png` vs `after-bad-email.png`, `before-name-only-spaces.png` vs `after-name-only-spaces.png`.

## 7. Verified / Unknown

**Verified [V]**
- The full submit → confirmation → inbox-record sequence works on a 390×844 touch profile. A 22.7 s draft video and 5 key frames were captured.
- All 15 visible phone tap targets in the nav, hero and form are ≥44×44. Two are exactly 44.
- Invalid input never reached the shared inbox in any probe (Δ0).
- Current form: no persistent or linked error text. Whitespace names and no-TLD emails get past the browser. The whitespace case dumps the user on an off-brand 400 page.
- Patch: 8/8 on the patched copy vs 5/8 on current. JS-off behavior is unchanged. The patch applies cleanly.
- Astryx exists (its README loaded) and is a React design system. The shadcn/ui and agent-browser READMEs were read.

**Unknown / not tested**
- Real iOS Safari and Android Chrome behavior: the native bubble's look and timing, and keyboard layouts. WebKit isn't installed here, and the headless recording doesn't render OS keyboards.
- Screen-reader output (VoiceOver/TalkBack) for both the native bubble and the patched `aria-describedby` errors.
- How production Netlify Forms handles whitespace names or a no-TLD email (probably stored [A]), and what success page or auto-reply production sends.
- **Which tools the owner already uses** (email, CRM, calendar, SMS). This decides the real "Environment" and connector. Ask before recommending one.
- GitHub metadata for the three repos (API blocked in this session). Astryx's maturity beyond "Beta" per its README.
- Desktop (≥900 px) nav tap targets, FAQ rows and footer: outside this phone brief, not measured.
