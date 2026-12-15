# NVICTUS landing page: creative brief (Creative Director)

Labels: **[V]** verified in this session · **[R]** reported (page copy or owner, not checked) · **[E]** estimate · **[A]** assumption

**Offer.** A free 20-minute call that gives an owner a straight answer on whether AI can help their business. Behind it are three paid tiers: Audit $997, Setup $2,497, Retainer $497/mo **[R]**. The page calls these "founding-client rates" and already marks them `TODO(confirm)`. The only client result is JLO Home Solutions. Keep it as written and don't add to it.

**Audience.** Owner-operators who aren't technical: contractors and home services, barbers, solo real-estate agents. Based in Louisville and working nationwide, built for Black, Brown and underserved owners who have been priced out **[R]**. They are busy, wary of vendors, and judge you on plain talk and a price you can check.

**Primary action (one).** **Book a Free 20-Minute Call**, which is the `discovery-call` form at `#book`. "See Which Tier Fits You" and the nav links are secondary. Gap: the tier buttons ("Start With an Audit", "Get It Built", "Keep the Edge") all land on a form labelled "Book a Free 20-Minute Call". Either rename them or say on the form that every path starts with the call **[V]**.

**Visual direction (from `index.html`).**
- *Keep:* black `#0A0A0A` with gold `#C9A84C` (8.66:1 contrast **[V]**), Crimson Text for display, DM Sans for body, the real Louisville skyline behind the CTA, and Chris's portrait. A real place and a real person is the strongest trust signal on the page.
- *Cut:* the phoenix field. `assets/phoenix.png` returns 404, so six animated spans draw nothing **[V]**.
- *Cut:* the gold shimmer on one headline phrase and the pulsing CTA glow. One reads as a template tell and the other as pressure.
- *Fix:* the all-caps mono labels in `--gray-dim` `#6B6B6B` are 3.72:1, which fails AA at 11–14px **[V]**. Move them to `--gray` (8.33:1).
- *Motion:* the page runs seven systems (particles, shimmer, pulse, phoenix, parallax, reveals, progress bar). Keep one: the hero particle network as the single "AI" moment. All of it respects reduced-motion **[V]**.
- *Imagery:* whether problem, services and skyline-desk were AI-generated is unknown. If they were, disclose it **[A]**.
- *Flag for the copy owner (not patched):* "Every month you wait, a competitor… figures this out first" applies pressure right under a heading that says "Zero pressure."

**Layout decision.** I couldn't use Stitch. `stitch.withgoogle.com` is blocked by this session's proxy (403), and the MCP endpoint needs an API key we don't have **[V]**. Instead I compared two local variants of the booking block at 390px and 1280px: `agent-reports/creative/cta-before-after-390.png` and `agent-reports/creative/cta-before-after-1280.png`. The comparison confirmed the decision. With the second button gone the block isn't empty, and the next-step note takes its place without leaving a gap. I didn't compare hero layouts, because that wouldn't change the primary-action decision. Current hero for reference: `agent-reports/creative/hero-current-390.png`.

**Tools reviewed** (README / SKILL.md read through raw.githubusercontent.com, nothing installed)
- *Anthropic frontend-design:* **useful.** Its list of "AI-default" tells (single-word headline accent, all-caps mono eyebrows, scattered fade-ups) matches this page and drove the cuts above.
- *UI UX Pro Max:* **marginal.** Its B2B-service rule says "professional blue", which would erase the black-and-gold brand. Its lead-form rule (ask only for what you need, confirm on success) matches what's already here. `gh api` on the repo was blocked (403); raw files were reachable.
- *Stitch Skills:* **not usable here.** It needs a Stitch account or API key, and wasn't needed for this decision.
- *Figma MCP guide:* **not useful now.** There's no Figma file, the source of truth is one HTML file, and Starter seats get 6 calls a month. Revisit if a designer joins.

**One improvement: one honest action in `#book`.** The "Pick a Time on the Calendar" button links to `#book`, the section it already sits in, so clicking it does nothing **[V]**. The patch removes that button and its "or book directly" divider. In their place it adds a note tied to the submit button with `aria-describedby`: *"What happens next: Chris reads your request and emails you to pick a time. We use AI tools to help draft some replies — a person checks every one before it's sent."* The note is marked `TODO(confirm)`. It also deletes the old comment that named specific schedulers, since the scheduling tool depends on what the owner already uses.
- Diff: `agent-reports/patches/creative.diff` (`git apply --check` passes **[V]**)
- Test: `node agent-reports/tests/creative.test.js [url]`. It runs 9 read-only checks at 390px and 1280px and exits 1 if any fail.
- **Before** (http://localhost:8787/): exit 1, 12 checks failed. The self-link, two actions in `#book`, and the missing note, disclosure and contrast checks fail at both widths.
- **After** (patched copy at http://127.0.0.1:8791/): exit 0, all pass **[V]**.

**Verified.**
- Capture → Respond → Convert at 390px with fake data. I clicked the hero CTA and submitted `[Creative] Test Owner`. The row appeared in `/demo/inbox` and the confirmation page says "will reply to … to set up your 20-minute call."
- Convert has no scheduling step. Booking is a manual email reply, and the calendar button does nothing.
- Also confirmed: the phoenix 404, the contrast ratios, and the test results before and after the patch.

**Unknown.**
- Whether Chris really reads and replies to every request himself, and whether replies are actually drafted with AI. The disclosure wording is **[A]** until he confirms it.
- **What tools does the owner already use?** (calendar, email, CRM). This stays open, and no scheduler or connector is recommended until it's answered.
- Whether one action raises submissions. There's no traffic data, so it needs a live test.
- Whether the Netlify form works in production. `docs.netlify.com` is blocked, and the local harness only stands in for it.
- The founding-rate, refund and guarantee claims, which already carry `TODO(confirm)`.
- Whether the images are AI-generated.
