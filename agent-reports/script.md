# Scriptwriter report: NVICTUS landing page and reel

Agent: Scriptwriter · Date: 2026-12-15 · Page reviewed: `index.html` at commit `be81266`, served by the local demo harness on http://localhost:8787/

Labels used below:
- **verified**: I checked it myself in the rendered page, the local demo, or a primary doc.
- **reported**: Chris (or the page Chris wrote) says it. I have not seen the underlying evidence.
- **estimate**: my own number.
- **assumption**: not yet confirmed. Chris needs to confirm it.

---

## 1. Reel script (vertical 9:16, about 28 s)

**Disclosure rule.** If any shot uses a HeyGen avatar of Chris, a label must stay on screen for that whole shot: **"AI avatar of Chris Conley (made with HeyGen)"**. If the reel shows JLO's own campaign video (an AI-made HeyGen video), that clip gets the corner label **"Clip: AI-generated with HeyGen"**. The caption carries the same disclosure. If Chris films himself on camera, only the JLO clip needs a label.

| Time | On-screen text | VO (Chris) | Source |
|---|---|---|---|
| **0–3 s HOOK** | Is AI worth it for YOUR business? | "Is AI actually worth it for a small business?" | A question, so no claim. It matches the proposed page headline (section 2). |
| 3–6 s | One real client result | "Here's one real result." | L1078 "Verified results, not testimonials we wrote for ourselves" |
| **6–15 s PROOF** | JLO Home Solutions · Louisville, KY<br>Facebook video + post made with HeyGen (AI video tool)<br>**Result: 4 new customers** | "For JLO Home Solutions here in Louisville, we made a Facebook video and post with HeyGen, an AI video tool. That campaign brought in four new customers." | L1088–1091 |
| 15–19 s | 1 verified result so far. We're early, and we say so. | "It's one result. We're early, and we'll tell you that straight." | L1099–1102 (the "We're early on purpose" card) |
| **19–28 s CTA** | Free 20-min call · Nothing to sign<br>Request a time: [site link, needs Chris]<br>We reply by email to set a time* | "Want a straight answer for your business? Request a free twenty-minute call. Nothing to sign. We'll email you back to set a time.*" | L1166–1167; *reply step is an assumption (see Q1) |

- VO length: 75 words, about 28 s at roughly 160 wpm (**estimate**). Do a timed read before locking it.
- The default cut leaves out the "500% engagement" figure. The only allowed form is an alt line: "[NEEDS BASELINE FROM CHRIS] 500% more engagement vs. ___ over ___". Do not publish it while it reads like that.
- The reel contains no urgency, scarcity, or "competitors are beating you" lines. "Founding rates / first 25" is out because it is TODO(confirm) at L977 and it is scarcity framing.
- Lines marked * must not ship until Chris confirms what happens after a submit.

**Caption (draft):**
> Is AI worth it for your business? Here's one real result: we made a Facebook video + post with HeyGen (an AI video tool) for JLO Home Solutions in Louisville, and the campaign brought in 4 new customers. It's one result so far, and we're early. Want a straight answer for your business? Request a free 20-minute call (link in bio). Nothing to sign. We'll email you back to set a time.* · AI disclosure: [the JLO clip / the avatar segments] were made with HeyGen. #Louisville #SmallBusiness

---

## 2. Page headline, subhead, form labels, button, post-submit message

| Element | Current (rendered) | Proposed | Why |
|---|---|---|---|
| H1 (L929) | "Your competitors are using AI. You're about to use it better." | "A straight answer on whether AI can help your business." | The current line is an unsourced claim used as fear framing. The proposed line reuses the page's own promise (L935) and matches the reel hook. **Not in my patch.** It is Chris's call and other agents may be working on the hero. |
| Subhead (L930) | "…answers your phones, follows up with leads, and buys back your time — in weeks, not quarters." | "Start with a free 20-minute call. If AI can't help your business, we'll tell you that too." | "In weeks" relies on a timing record no one has verified (see FAQ L1131). The proposed line makes no claim the page can't back. Not patched. |
| Footer line (L1167) | "Every month you wait, a competitor in your market figures this out first. **The call is free…**" | "**The call is free, there's nothing to sign, and you'll leave knowing what's worth automating — whether you hire us or not.**" | The fear sentence sits right under "Zero pressure". **Patched.** |
| Label: Name | NAME (required) | NAME | No change |
| Label: Email | EMAIL (required) | EMAIL | No change |
| Label: Phone | PHONE (optional field, not marked) | PHONE (OPTIONAL) | **Patched** |
| Label: Business | WHAT'S YOUR BUSINESS? (optional field, not marked) | WHAT'S YOUR BUSINESS? (OPTIONAL) | **Patched** |
| Pre-submit note | none | "After you send this, we'll reply by email to set a time for your 20-minute call." | **Patched**, with a TODO(confirm) comment. Deliberately has no response time. |
| Submit button | "Book a Free 20-Minute Call" | "Request My Free 20-Minute Call" | Submitting books nothing. **Patched.** |
| "Pick a Time on the Calendar" (L1185) | `href="#book"`: scrolls back to the section it is already in | Removed, and kept as a commented TODO to restore once a real scheduling URL exists | **Patched** |
| Post-submit (local demo, `demo/server.py`) | "Got it — you're on the list. Thanks, {name}. We received your request and will reply to {email} to set up your 20-minute call." | Fine as written. It is only a local stand-in. | — |
| Post-submit (Netlify, live) | No `action` on the form, so Netlify shows its **generic success message with a link back** (Netlify docs, see section 5) | A custom `/thanks/` page via `action="/thanks/"`: "Got it, your request is in. We'll reply by email to set a time for your free 20-minute call." | **Not patched.** No /thanks page exists yet, and the wording needs Chris (Q1, Q3). A static page can't show the visitor's name without JS. |

Nav and hero buttons still say "Book a Free 20-Minute Call" (L905, L918, L932). They only scroll to the form, which now states the real next step, so I left them alone to keep the diff small. If Chris wants strict wording everywhere, change them to "Request".

---

## 3. Claim ledger

| # | Claim (reel or proposed copy) | Source | Label |
|---|---|---|---|
| 1 | JLO Home Solutions is a client: home services, Louisville, KY | index.html L1091; Chris's brief | reported (Chris labels it VERIFIED RESULT on the page; I have not seen the underlying records) |
| 2 | NVICTUS made a Facebook video + post with HeyGen for JLO | L1090 | reported (same) |
| 3 | The campaign brought in 4 new customers | L1090 | reported (how they were counted and the time window are unknown, see Q5) |
| 4 | "500% engagement growth" | L1090; the HTML comment at L1085–1086 says it has no baseline or window | **excluded**. Needs a baseline from Chris. |
| 5 | That is the only verified result so far / "we're early" | L1099–1102; Chris's brief | reported |
| 6 | The call is free | L905, L932, L1167 | reported (offer). Verified that the form asks for no payment. |
| 7 | The call is 20 minutes | L905, L932, L1166, L1179; demo response | reported (offer). Verified that every CTA says the same length (test C1). |
| 8 | Nothing to sign | L1167 | reported. Verified that the form has no terms or agreement field. |
| 9 | "We'll email you back to set a time" | `demo/server.py` confirmation copy (a local stand-in) | **assumption**. Chris must confirm (Q1). |
| 10 | "If AI can't help, we'll tell you that too" (proposed subhead) | L935 | reported (Chris's own page copy) |
| 11 | HeyGen is an AI video tool | General product description. HeyGen was not reviewed in this pass. | assumption (low risk) |
| 12 | VO runs about 28 s | 75 words at about 160 wpm | estimate |
| 13 | On Netlify the live form shows a generic success page | docs.netlify.com/manage/forms/setup/ "Success messages", read 2026-12-15 via Firecrawl; form markup L1169 has no `action` | verified (doc + markup). The live site itself is untested. |

Claims I kept out of the reel and flagged on the page: "Your competitors are using AI" (L929, no source); "He's spent years deploying automations…" and "working with businesses nationwide" (L1067–1068, no evidence given); "typically live within 2–4 weeks" and "most owners find one item…" (L1126, L1131, which imply a track record that isn't verified); the refund guarantee, the don't-pay-the-balance guarantee, retainer terms, and founding rates (all TODO(confirm) at L977, L1010, L1125, L1146, L1152).

---

## 4. Promise-vs-delivery table

| Promise | Where stated | What the page or response actually does | Match? |
|---|---|---|---|
| "Book a Free 20-Minute Call" | L905, L918, L932 (links), L1179 (submit) | The links scroll to the form. Submit sends a *request*. Nothing gets booked. The local demo replies "will reply… to set up your 20-minute call". On Netlify the visitor gets a generic success page. | **No** for the submit button (test C7). Fixed in the patch. The links are acceptable. |
| "Pick a Time on the Calendar" | L1184–1185 | `href="#book"` scrolls back to the section the visitor is already in. There is no calendar. | **No** (test C2). Fixed in the patch by removing it until a real URL exists. |
| "Twenty minutes" / "20-Minute" | L905, L918, L932, L1166, L1179; demo response | Every CTA and the demo response say 20 (test C1, C8). The actual call length depends on Chris. | Yes on the page. Actual call: unknown. |
| "Zero pressure" | L1166 | The next line is "Every month you wait, a competitor in your market figures this out first." | **No** (test C4). Fixed in the patch. |
| "Free" / "No obligation" / "nothing to sign" | L935, L1167 | The form asks only for name, email, phone, and business. No payment, no terms checkbox. | Yes on the page (verified in the rendered form). |
| "A straight answer" / "you'll leave knowing what's worth automating" | L935, L1166–1167 | This is delivered on the call, not by the page. | Unknown |
| What happens after submit | Not stated anywhere on the current page | Local demo: "will reply to {email}". Netlify: generic message with no next step. | **No**: the page is silent (test C5). The patch states it, pending Chris's confirmation. |
| Which fields are required | Not shown | The browser enforces name and email. Phone and business are optional but not marked. | **No** (test C3). Fixed in the patch. |
| Response time | **None stated** (checked: the page and demo contain no "hours", "24", "business day", or "same day" commitment) | n/a | No promise exists, and I didn't invent one. See Q1. |
| Lead reaches Chris | Implied | Local: the lead lands in `/demo/inbox` (test C9). Live: depends on Netlify form detection and notification settings. | Local yes. Live unknown (Q2). |
| Reel: "Request a free 20-minute call… we'll email you back" | Reel CTA | After the patch, the page form and the demo response say the same thing. Live Netlify response does not (negative control below). | Local yes. Live **no** until a custom success page exists. |

---

## 5. Tools reviewed

- **Agent Browser** (github.com/vercel-labs/agent-browser). I read the README on 2026-12-15 via raw.githubusercontent.com; `gh api` for this repo returned 403 in this session. I did not install it, as instructed. It is a Rust CLI and daemon over CDP. You `snapshot` the page into an accessibility tree with refs like `@e1`, then act on a ref. It needs `agent-browser install` to download Chrome for Testing. It does have a real advantage for CTA audits: the README says a click *fails* when the target is hidden or covered, instead of reporting success. It also has an MCP mode. My verdict: good for an agent poking around a page interactively. It isn't needed here. Preinstalled Playwright gave a repeatable, scriptable pass/fail test with no download, no daemon, and the same browser engine. None of its claims are verified by me because I didn't run it.
- **Playwright (preinstalled, Chromium)**: used for the test and screenshots. It worked. I set `reducedMotion: 'reduce'` so the scroll-reveal animation doesn't interfere.
- **Netlify Forms docs**: a direct fetch of docs.netlify.com was blocked by the proxy, so I read https://docs.netlify.com/manage/forms/setup/ through Firecrawl on 2026-12-15 (cached copy, 2026-12-15). What matters here: with no `action`, visitors are "redirected to a page with a generically styled success message with a link back". A custom page needs `action="/path"`. I could not read the exact default wording because it is an image in the docs.
- **HeyGen**: not reviewed. It was only cited as the tool behind the JLO result.
- **Connectors / scheduler / CRM**: none recommended. The original TODO at L1182 named two schedulers, and I made my patch comment generic. Chris should first say what he already uses (Q4).

---

## 6. One improvement: make the booking CTA block deliver what it promises

- Patch: `/home/user/nvictus-site/agent-reports/patches/script.diff` (index.html only; 13 added / 8 removed lines). The changes:
  1. Removed the fear line under "Zero pressure".
  2. Marked Phone and Business "(optional)".
  3. Added a pre-submit next-step note (`#form-next`, linked to the button by `aria-describedby`) with a TODO(confirm) and no response time.
  4. Changed the submit button to "Request My Free 20-Minute Call".
  5. Removed the self-pointing "Pick a Time on the Calendar" link and left a TODO to restore it with a real URL.
  6. Added one CSS rule.
- Test: `/home/user/nvictus-site/agent-reports/tests/script.test.js`. Run it with `node agent-reports/tests/script.test.js [URL]` (default http://localhost:8787/). It exits 0 if every check passes, 1 on any failure, and 2 if it can't run. It submits one `[Script] Test Lead <stamp>` with an example.com email. Checks C1–C9 are listed in the tables above.

| Run | URL | Result |
|---|---|---|
| Current page (shared demo) | http://localhost:8787/ | **exit 1**: 4/9 checks did not fail. FAILED C2 (dead calendar link), C3 (optional fields unmarked), C4 ("Every month you wait"), C5 (no next step), C7 ("Book" button, no booked time) |
| Patched copy (my server, scratch) | http://localhost:8792/ | **exit 0**: 9/9 |
| Negative control: patched page + a generic "Thank you! Your form submission has been received." response, standing in for Netlify's default | http://localhost:8793/ (temporary) | **exit 1**: C8 fails (no 20-min or email-reply step). So the test does catch the live-site gap. |

Before and after screenshots (mobile and desktop) of the `#book` block are in `/tmp/claude-0/s/244752116253/scratchpad/script/` (`current-*-book.png`, `patched-*-book.png`). I checked the mobile layout of the patched block: the labels, note, and button render cleanly.

Shared inbox: my runs against :8787 added **2** `[Script] Test Lead …` rows, from the first run and the re-run after I loosened C6/C8 for static thank-you pages. The patched runs wrote only to the scratch copy's inbox.

---

## 7. Verified / Unknown

**Verified**
- The rendered CTA copy, labels, and button text, and that the calendar link points to `#book` (Playwright, :8787).
- Every CTA states 20 minutes.
- The page and demo make no response-time commitment.
- A local submit returns 200 with "will reply to {email} to set up your 20-minute call", and the lead appears in `/demo/inbox`.
- The form has no `action`, so on Netlify the visitor sees the generic success page (markup plus Netlify docs).
- The patch makes all 9 checks pass. The test fails on the current page and on a generic success response.

**Unknown**
- What the live Netlify site shows after a submit, and whether form detection and notifications are on. I did not test the live site.
- Who replies to a request, how, and how fast.
- Whether the call is really 20 minutes, free, and pressure-free in practice.
- How JLO's "4 new customers" was counted and over what window, and whether JLO has approved being named or shown in a reel.
- Whether the reel will use Chris on camera or a HeyGen avatar.
- The site URL for the CTA.
- Whether a scheduler exists.
- Everything about Agent Browser beyond its README.

---

## 8. Questions for Chris

1. When someone submits the form, who replies, by what channel (email? text?), and within what window? I wrote "we'll reply by email" with no time. Confirm it or give me the real wording.
2. Is Netlify form detection on for the live site, and are submission notifications going to an inbox you check?
3. Do you want a custom thank-you page (`action="/thanks/"`) that repeats the confirmed next step? Right now live visitors get Netlify's generic message.
4. What do you already use for your calendar, booking, email, and CRM? I'm asking before anyone suggests a scheduler or connector to bring back "Pick a Time".
5. JLO Home Solutions: may we name them and show their video in a reel? Over what period were the 4 new customers counted, and how?
6. The 500% engagement figure: what's the baseline and the time window? If none exists, should we drop it from the page as well?
7. Reel: you on camera, or a HeyGen avatar of you? Either is fine, but the avatar needs an on-screen label.
8. What link should the reel CTA and link-in-bio point to?
9. Can you back up "Your competitors are using AI" (H1) and "spent years deploying automations… nationwide" (About), or should we soften them?
10. The FAQ says "typically live within 2–4 weeks" and "most owners find one item that covers the fee". How many completed audits and builds are those based on?
