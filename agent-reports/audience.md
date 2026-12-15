# Audience Intelligence: NVICTUS landing page

Agent: Audience Intelligence · Date of all access: **2026-12-15** · Scope: read-only review of `index.html`, one local demo run, one proposed patch.

Labels: **verified** = I read the primary page or document myself. **reported** = a figure a publisher states, where I did not read the underlying dataset. **estimate** = my own number. **assumption** = not checked.

---

## 1. Tools reviewed

**UI UX Pro Max** (https://github.com/nextlevelbuilder/ui-ux-pro-max-skill). I read `README.md`, `CLAUDE.md`, `.claude/skills/ui-ux-pro-max/SKILL.md`, `src/ui-ux-pro-max/data/landing.csv` and `src/ui-ux-pro-max/data/ux-guidelines.csv` from the `main` branch through raw.githubusercontent.com. I did not install it. `gh api` was refused (HTTP 403: GitHub access to this repo is not enabled for this session), so I could not confirm the commit, release tag or star count.

- **What it is:** a coding-agent "skill". It is a set of local CSV files (styles, palettes, 74 font pairings, 141 UX guidelines, 34 landing-page patterns, chart types, stack notes) plus a Python standard-library BM25 search script (`scripts/search.py`). The script also has a `--design-system` generator that maps a product type to a style, palette and fonts. You install it through the Claude plugin marketplace, `gh skill install`, or the npm CLI `ui-ux-pro-max-cli` (the `uipro` command). The README says the scripts make no network calls. It also advertises a paid "Premium" version.
- **Does it help this role? No.** It holds no customer, audience, objection or market data. Its "194 reasoning rules" map an industry to a visual style; they say nothing about what a Louisville barbershop owner worries about. It cannot produce a single observation for this report.
- **Where it helps a little:** its Forms guidelines are a useful checklist for the lead form. They include #54 visible labels, #59 "Mark required fields clearly", #61 submit feedback and #106 redundant entry. The current form passes on visible labels and autocomplete. It does not mark optional fields: phone and business are optional but look the same as required ones. My patch marks its new field "(optional)" for that reason. The design and accessibility agents will get more out of this tool than I did.

**Research tools I used:** Firecrawl (search, plus scraping the PDFs and press release) and Scrape Creators (Reddit search). The network proxy refused direct `curl` to advocacy.sba.gov, icic.org and newsroom.paypal-corp.com (403, host not allowed), so I read all three through Firecrawl's scraper.

---

## 2. Three observations

| # | Observation | Exact quote / stat | Source + date | Label | Page decision or hypothesis | Metric + threshold |
|---|---|---|---|---|---|---|
| 1 | The most common reason very small firms give for not planning to use AI is **"it doesn't apply to my business"**, not cost or fear. Lack of knowledge is the top barrier in a second survey. | "nearly 82 percent of businesses under five employees reported relevance as a reason they were not planning to use AI in the near future." Corroboration: ICIC Chart 20 says 71.9% of non-adopters chose "I don't know enough about new digital tools". | U.S. SBA Office of Advocacy, *Research Spotlight: AI in Business: Small Firms Closing In* (R. Press), **published 2025-09-24**. https://advocacy.sba.gov/wp-content/uploads/2025/09/Research-Spotlight-AI-in-Business-Small-Firms-Closing-In_-092425.pdf · ICIC, *How Small Business Owners Are Learning, Using, and Understanding AI*, **Feb 2025** (survey Aug 2024, Intuit-supported). https://icic.org/wp-content/uploads/2025/02/ICIC_AI-In-Business_Report.pdf | **verified** (read both PDFs). **Older data flag:** the SBA figure comes from the Census BTOS AI supplement fielded **Dec 2023 to Feb 2024**. ICIC's non-adopter base is only **n=152** (unweighted). | The hero opens with competitor fear ("Your competitors are using AI"). That does not answer "does this even apply to a barbershop?" The page's best line against this belief is already there: "*if the answer is no, we'll tell you that too*". **H1:** a one-line answer to the relevance question next to the form ("Not sure AI fits a business like yours? That's what the 20 minutes is for.") will lift form submissions. *Not implemented. Copy agent to decide.* | Form submits ÷ unique visitors who reach `#book`: **≥15% relative lift** over ≥300 `#book` visitors per arm. **Blocked:** the page has no analytics today (see Unknown). |
| 2 | Owners describe their business **by the apps it runs on** and judge AI by whether it works inside them. They are also wary of hiring an "AI consultant". | One owner of a small food business on r/smallbusiness wrote that ChatGPT "can't interact with my web based business apps such as Square or Quickbooks" and "I don't want to hire an 'AI consultant.'" (brief quote, paraphrased context, no username kept). Corroboration: ICIC Chart 20 says 26.2% of non-adopters find AI tools "too time-consuming to implement". | Reddit r/smallbusiness post "What can AI actually do for a small non tech food industry business?", **posted 2026-10-22**. https://www.reddit.com/r/smallbusiness/comments/1xcmlcy/what_can_ai_actually_do_for_a_small_non_tech_food/ · ICIC Feb 2025 (above) | **verified** that the post says this (read through the Scrape Creators API). It is **one anecdote**, not representative. | The Setup card promises "**Runs on the tools you already pay for**", but the form never asks which tools. So the first reply has to ask, and an owner who expects a sales pitch may not answer. **Decision (the one improvement, §4):** add an optional field, "What tools do you already use? (optional)", and save it with the lead as `tools`. | **Fill rate:** ≥50% of submissions include a non-empty `tools` value over the first 30 real submissions. **Guardrail:** submits per `#book` visitor no more than 10% (relative) below the 30-submission baseline. **Respond quality:** in ≥80% of leads that name a tool, Chris's first reply refers to that tool and needs no clarifying question (manual check of the inbox and sent replies). |
| 3 | Interested owners are **stuck, not skeptical**. Data privacy and security top the barrier list, followed by unclear ROI. Owners from minority groups were about twice as likely to report low comfort with AI. | "38% worry about data privacy and security", "34% don't yet see a clear use case or return on investment", "74% would adopt with clearer ROI evidence", "these Explorers aren't skeptical—they're stuck." (These describe "Explorers", 51% of the sample.) Also ICIC Chart 18: **24.1%** of minority owners vs **12.1%** of non-minority owners report *low* comfort using AI. ICIC Chart 20: **30.4%** of non-adopters chose "I don't know how to keep sensitive data safe when using AI". | Reimagine Main Street (Public Private Strategies Institute) with PayPal, press release **2025-06-10**, survey of 947 small businesses fielded **May 2025**. https://newsroom.paypal-corp.com/2025-06-10-Beyond-Efficiency-Small-Businesses-Look-to-AI-for-Competitive-Edge,-New-Survey-Shows · ICIC Feb 2025 (above) | Press release **verified** (read). The survey figures are **reported**: I did not read the underlying Reimagine Main Street report. **Funding flag:** PayPal and Intuit both sell to small businesses. ICIC figures verified (read), with the small n flagged above. | The FAQ answers six objections (price, speed, not technical, vendor vs us, bad build, lock-in). **None covers data or customer information**, which is the top stated barrier for "explorers". The ROI objection is already handled ("ranked by ROI, with the math shown"). **H3:** a plain-English FAQ, "What happens to my business and customer data?", will reduce privacy questions on calls and raise booking among cautious owners. *Not implemented:* only Chris can state his real data practices, and writing that copy for him would risk inventing commitments. | The FAQ item is opened by **≥10%** of visitors who reach `#faq` (needs click tracking), and the share of discovery calls where the owner raises data or privacy **falls from baseline by ≥25%** over the next 20 calls (Chris logs one line per call). |

---

## 3. Strongest counter-case

**The page's main CTA may look like the spam owners are learning to ignore.** On r/smallbusiness (posted **2026-10-10**, https://www.reddit.com/r/smallbusiness/comments/1x2bvi5/what_should_i_think_or_know_about_ai_automation/), someone from a family business said they get "too many emails calls spams" selling AI or automation. They are "very skeptical of paying anyone". In capital letters, they said they would block anyone who messages them offering a "FREE CONSULTATION" (paraphrased; no username kept). **Label: verified (read), one anecdote.**

- "Book a **Free** 20-Minute Call" plus the urgency line "Every month you wait, a competitor in your market figures this out first" uses the same pattern as that spam. An optional form field does nothing about it. If this objection dominates, the higher-leverage fix is tone (less urgency, more "we'll tell you if it's not worth it"). I'm handing that to the Copy and Conversion agents.
- **The hero's premise is weak for micro-businesses.** The same SBA/BTOS data shows **9.1%** of firms under 250 employees using AI to produce goods or services (3 months ending Aug 2025; 10.1% for 1 to 4 employees). For most local trades, "Your competitors are using AI" is probably not true yet. Other surveys report 25% or more under broader definitions (Reimagine Main Street: "25% have already integrated AI into daily operations"). The figures differ by definition, so the line is at best unproven, and the truth rules say no copy that pressures or misleads. **Flag for the Copy agent.** I did not change it.
- **Against my own improvement:** each extra field adds friction. Observation 2 rests on one Reddit post. Some owners may not know what counts as a "tool" and may leave it blank or type "none". That is why the field is optional, the threshold is a fill rate rather than a conversion lift, and there is a guardrail.

---

## 4. One improvement: ask what tools the owner already uses (optional field)

**Why this one:** it is the only one of the three that (a) closes a gap between a promise on the page ("Runs on the tools you already pay for") and what the form captures, (b) puts Chris's standing rule ("ask what tools the owner already uses before recommending a connector") into the Capture step, and (c) can be fully tested on the local demo without inventing claims.

- **Patch:** `/home/user/nvictus-site/agent-reports/patches/audience.diff` (+6 lines; `git apply --check` passes). It adds one optional `<input name="tools">` after "What's your business?", labelled "What tools do you already use? (optional)", with the placeholder "e.g., Square, QuickBooks". It also adds a one-line `.optional` style and an HTML comment saying the field must stay optional. It changes no required fields and no copy elsewhere.
- **Test:** `/home/user/nvictus-site/agent-reports/tests/audience.test.js` (Node + Playwright). Run: `NODE_PATH=$(npm root -g) node agent-reports/tests/audience.test.js`. It uses `BASE_URL`, default `http://localhost:8787/`, and exits 1 on any failure. It checks four things:
  1. The field exists, with a `<label for>` that says "optional".
  2. The field is not required, and the required set is still exactly `name` and `email`.
  3. At 375px wide the field is visible, at least 44px tall, doesn't overflow, and its placeholder isn't clipped.
  4. Capture → Respond: it submits one `[Audience]` fake lead and confirms that `/demo/inbox` stores `tools` exactly as typed. It submits only when checks 1 to 3 pass, so running it against the unpatched page adds nothing to the inbox.
- **Hypothesis (from Obs. 2):** fill rate ≥50% over the first 30 real submissions; guardrail: submits per `#book` visitor no more than 10% relative below baseline; ≥80% of tool-naming leads get a first reply that refers to their tool without a clarifying question.

**Local Capture → Respond → Convert demo (sample data only)**

| Run | Target | Result |
|---|---|---|
| Baseline demo | live harness `:8787`, current page | Form fields are `name*`, `email*`, `phone`, `business`. Submitted `[Audience] Baseline mxp367ap` with fake bakery data. Got "Got it — you're on the list". The inbox record holds `name/email/phone/business` and **nothing about tools**, so the reply would have to ask first. |
| Test **before** | live harness `:8787` (unpatched) | `FAIL form has a field named "tools"`, exit **1**, no submission |
| Test **after** | patched copy served by a second instance of `demo/server.py` on `:8797` from my scratch directory (inbox in scratch, not the shared inbox; I stopped it afterwards) | **8/8 PASS**, exit **0**. The inbox record holds `"tools": "Square, QuickBooks (fake demo data)"`. Mobile: field 295×53px, placeholder 177px fits in 213px. |

Iteration note: my first placeholder ("e.g., Square, QuickBooks, a paper calendar") was clipped at 375px (310px of text in a 213px box), so I shortened it and added check 3. The existing "What's your business?" placeholder is also slightly clipped on mobile; I left it alone because it is outside my scope.

---

## 5. Verified / Unknown

**Verified (by me, 2026-12-15)**
- The page has no FAQ about data or privacy. It promises "Runs on the tools you already pay for". The form collects name, email, phone and business only, with name and email required (read `index.html` lines 1117 to 1181 and the live DOM).
- All quotes and statistics in §2 and §3 come from documents and posts I read, apart from the Reimagine/PayPal figures, which I read in the press release but not in the underlying report.
- The patch applies cleanly. The test fails on the current page and passes 8/8 on the patched copy. A `tools` value flows into the local demo inbox.
- What UI UX Pro Max is, from its README, SKILL.md and data files.

**Unknown / open questions for Chris**
- **What tools does the owner (Chris) already use** for the lead inbox, CRM, calendar and email after Netlify Forms? I recommend no connector. Whether the `tools` value should flow into a CRM, and which one, is open.
- **Assumption:** Netlify Forms will pick up the new `tools` input when the static HTML is deployed. Not tested here; confirm on the first real submission.
- **No analytics on the page**, so the conversion guardrail and H1 can't be measured yet. Founding-client volume (25 spots) is far too small for a statistically valid A/B test. Treat the thresholds as directional, read per 30 submissions.
- Whether real NVICTUS prospects match these national samples. None of the sources is Louisville-specific, and only ICIC splits results by owner race.
- Chris's actual data-handling practices (needed before H3 copy can be written).
- The UI UX Pro Max commit or version reviewed: GitHub API access was refused, so I only know it was `main` as served on the access date.
- No real customer evidence was used or stored. The only inbox writes are my two `[Audience]` fake leads: one on `:8787`, and one on my scratch instance that never reached the shared inbox.
