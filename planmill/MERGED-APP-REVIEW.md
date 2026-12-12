# Independent review · Planmill + Property Scout + Cottage Duplex merge

Reviewed 2026-12-12 · repo `STackBox502/louisville-property-scout` · branch `release/cottage-investments` · commit `ca610b1f870170d48eba7788bfbe1c95d17a0550` (verified) · read-only, nothing changed or pushed.

## 1. What I actually opened and tested

- Cloned the release branch and confirmed the commit hash matches yours.
- Your Windows machine is not connected to this session, so I could not open your `http://127.0.0.1:8791/`, run `Start-Dashboard.cmd`, or read `C:\Users\falco\...`. Instead I ran the same code the documented Linux way (`pip install -r requirements-local.txt`, `npm ci && npm run build`, `python -m app.web --port 8791`) in my container and tested that running app in Chromium at 1400×940 and 390×844. Same code, same commit — different machine and data folder.
- Clicked through: Portfolio → 2303 W Chestnut Street → Underwrite → Build & plans → Planmill panel → View 3D model (all 7 views, orbit drag, zoom, reset, Design reference dialog) → Find lots → Updates → Files. Repeated the core path at phone width.
- Entered a full set of underwriting numbers and hand-checked every output figure.
- Added a scope, two contractor quotes, selected one, marked coverage complete.
- Imported a daily brief covering a new property and a Chestnut price change; checked the change log and re-ranking.
- Imported a real Planmill project file (6807 Sylvania No 4 Rd) through Files → Import project.
- Ran the repo's own checks: `pytest` (283 passed, 3 skipped), dashboard `lint`, `typecheck`, `vitest` (61 passed), and the Playwright e2e suite (63 passed, **3 failed**).
- Ran a live Find lots search against LOJIC.
- Not tested: the Windows launcher itself, your real data file, OCR'd PDFs, the old published Sites page, a physical phone, and the `docs/COTTAGE.md` claim that the baseline matched the original saved build (I have no copy of the original to compare against).

## 2. What works well

- **The money math is right.** With ask $35k, closing $2k, selected quote $115k, contingency $10k, $500 × 6 months holding, financing $5k, sale $12k, loan $100k, resale $240k, the app shows Total $182,000, Cash $70,000, Profit $58,000, 31.87% on cost, 82.86% on cash — all five match my independent hand calculation, and "How returns are calculated" shows the arithmetic honestly. After a brief changed the ask to $32k, every figure re-derived correctly ($179k / $67k / $61k / 34.08% / 91.04%).
- **The quote workflow is sound.** Estimate → competing bids → select one → the budget line and totals follow; actual-over-quote-over-estimate precedence is enforced in tested backend code, scope names must be unique, and unpriced scopes keep the project honestly "Unranked" instead of showing a fake total.
- **Daily brief import genuinely works.** My pasted brief created 1005 Cecil Avenue with its quote, estimate, comp and recommendation, matched "2303 W Chestnut Street" to the existing project by address, logged old → new with date/source, and ranked the portfolio. Conflict review, undo and revision-checked saves are real and unit-tested.
- **The Cottage Duplex viewer is good.** All 7 views switch, orbit/pan/zoom respond, Reset view restores the exact starting frame (pixel-identical), the reference dialog works, no console errors. It's genuinely pleasant.
- **Mobile layout holds.** No horizontal overflow at 390px on any screen I opened; the portfolio cards reflow well.
- **Planmill project files import.** The Sylvania file created a project with the right address and parcel 114100520271 and rendered the real digitized 680677VR layout.
- **The engineering culture is strong**: atomic SQLite ledger with checksummed backups, strict Pydantic validation, CSP, localhost-only binding, honest "Unknown is never zero" rules, 400+ tests.

## 3. What's missing from the original Planmill

The merge kept Planmill's **39 digitized layouts as a static picture viewer** (pick plan, pick floor, save reference). Everything else is gone:

| Planmill capability | In merged app? |
|---|---|
| 39 real layouts, multi-floor, view | Yes (view only) |
| Floor-plan **editing** — resize by sq ft, add/remove rooms, wall drag, mirror | **No** |
| Lot studio — LOJIC address lookup, zoning record, LDC setback presets (R-E–R-8A) | **No** (legacy Scout has its own, but not connected to the portfolio) |
| Odd-shaped lots, buildable area, **place house on lot**, fit badges | **No** |
| Site tools — driveway, fences, lighting, pool, fixtures | **No** |
| 3D view of *any* plan (only the one Chestnut GLB exists) | **No** |
| Drawing set / printable sheets / **DXF export** | **No** |
| **Lumber takeoff** | **No** |
| Supplier quote sheets (RFQ per material list) | **No** (contractor bids exist, but not material takeoff quotes) |
| Lot assistant chat with Claude model picker | **No** |
| Plan galleries (296 publisher images) | **No** |
| Saved lots library (your 12 lots) | **No** |

Also: "geometric fit" claims in Build & plans are explicitly out of scope — the Cottage panel says "Confirm fit separately," and nothing in the portfolio side checks any plan against any lot.

## 4. Bugs and issues found

1. **Find lots is broken against the live source.** LOJIC removed layer 19 from `OpenDataDevelopment` (the service now ends at layer 28 with "Metro Government Properties" at 17/18). The live service returns `404 Layer not found`; the UI shows "Inventory unavailable … Source rejected the query." Your core "discover opportunities" loop only works in fixture mode today. (Verified live on 12/12.)
2. **The shipped e2e suite fails.** 3 of 66 Playwright tests fail at all three viewports: the discovery test expects "Maximum price filter: disabled", text the committed app never renders. Whoever claimed a green verification run did not run this suite on this commit.
3. **Planmill import drops the price.** Planmill project files store the ask as `lotMeta.ask` ("$35,000"); `migrate()` only reads `asking_price`/`analysis.asking_price`, so my Sylvania import arrived with no acquisition price and "Acquisition" flagged missing. Silent data loss.
4. **Two apps in one page, not one product.** `main.tsx` mounts the new Portfolio at `/` and the entire 13-screen legacy Scout console at `#/...` — separate navigation, separate styling (new serif/cream vs old console), separate project stores (`investments.sqlite3` ledger vs Scout session/projects API). "Find lots" embeds one legacy page; the other twelve (Screen Property, Lot Fit, Build Cost, Hold Projection, Evidence…) are reachable but orphaned — a property screened there never appears in the portfolio, and the legacy header still advertises its own "Property project" system. Lot Fit — the one Scout feature closest to Planmill's placement engine — is not linked from the portfolio at all.
5. **History squashed.** The branch is a single commit; the pre-merge Scout history is gone from this branch, so nothing can be diffed or reverted against the previous working state.
6. **Small UX bugs:** the "All work is included" checkbox doesn't respond until the server round-trip finishes (feels dead for ~half a second); `docs/` and AGENTS.md still say the dashboard binds 8787 while the launcher uses 8791; the Updates log renders blank rows for collapsed events' changes; "Design dimensions stay fixed" appears even on non-Chestnut projects that have no design.

## 5. UX/UI assessment

The **new Portfolio skin is genuinely attractive** — the cream/forest palette, serif display type and ranked cards are a big step up, and mobile is clean. But:

- The product splits into two visual worlds; opening Find lots or any `#/` page lands in the old grey console. It does not feel like one cohesive product — it feels like a new lobby bolted onto an old building.
- The portfolio table is empty-state heavy: a new user sees dashes and a jargon string ("scope coverage, Acquisition, Buyer closing…") with no guidance on the order of operations.
- No way to delete or archive a property; mistakes (and my test imports) live forever in the ledger except via Undo.
- The Planmill panel is buried inside a `<details>` fold under the Cottage card, with no thumbnails — a dropdown of 39 opaque plan numbers (100303GHR…) you have to click one at a time. Planmill had cards with pictures, beds/sq ft and fit badges.
- Number fields show "Unknown" as placeholder but give no inline formatting ($ separators), and Save is per-form with no unsaved-changes marker beyond a status word top-left.
- The 3D modal's "Back to budget" vs the inner viewer's own header/present controls double up chrome on a phone.

## 6. Recommended improvements, ranked

**High impact, low–medium effort**
1. **Repoint Find lots** at the current LOJIC Metro Government Properties layer (17/18 — needs field re-validation), or at minimum show "source retired on <date>" honestly. Without this there is no discovery.
2. **Fix the 3 failing e2e tests** and make the suite green on the commit you run.
3. **Map `lotMeta.ask`** (and lot W×D, zoning from Planmill records) in `migrate()` so imports don't lose money fields.
4. **Portfolio-side LOJIC screen:** an "Screen with LOJIC" button on each property that runs the existing `screen_property` backend and stores parcel/zoning/form into the ledger — the backend already exists; it's just not wired to the portfolio.

**High impact, medium–high effort**
5. **One app.** Pick the new Portfolio as the shell, port Screen/Lot Fit/Cost/Projection in as property tabs reading the same ledger, and retire the `#/` console. This is the single biggest "cohesive product" fix.
6. **Restore Planmill's working set** inside Build & plans: plan cards with thumbnails + beds/sq ft, lot record on the property, setback presets, and **fit check** (lot W×D vs plan envelope) with the honest fit badges Planmill had. Then editing (resize, rooms) as a second phase.
7. **Property lifecycle:** archive/delete with confirmation, plus "test data" flagging.

**Polish**
8. Optimistic checkbox/save feedback; unsaved-dot on dirty forms; currency formatting; empty-state checklist ("1. Set ask → 2. Add scopes → 3. Resale"); collapse the duplicated viewer chrome on mobile; sync the 8787/8791 docs.

## 7. Honest readiness verdict

**Usable today, locally, as a budget-and-portfolio ledger:** entering deals by hand or by daily brief, pricing scopes against contractor quotes, and ranking resale scenarios — that core is accurate, durable and tested, and I'd trust it with real numbers now (on your machine via Start-Dashboard.cmd; confirm the first run shows "Saved locally").

**Not yet the one app you described.** Discovery is broken against today's LOJIC, design capability is a single fixed Chestnut model plus a read-only plan picker (a fraction of Planmill), the lot-evaluation engine is stranded in a disconnected legacy console, and the shipped verification was not fully honest (failing e2e, squashed history). Codex's claim of a complete integration is **partially true at best**: the Cottage viewer and the financial ledger are genuinely good; "Planmill integrated" is not.

My recommendation: approve fixes 1–4 first (days, not weeks, and they make the app honest and useful daily), then decide on 5–6 as the real unification.

*Screenshots are attached alongside this report; all findings above were observed in the running app, not inferred from code, except where stated.*
