# Build prompt: merge Planmill into the Property Scout dashboard

## Goal
Make one app where Chris finds a lot in Property Scout and, without re-typing anything, checks it in Planmill: zoning and setbacks, which saved plans fit, the rendered layout, the site plan, drawings and takeoff. One login, one data store, one place where each project is saved.

## Sources
- **Planmill (feature source):** `STackBox502/nvictus-site`, branch `claude/nice-meitner-jol8kf`, folder `planmill/`. Feature list: `planmill/WHAT-IT-DOES.md`. Live reference: https://claude.ai/artifact/Eff1GztjRobdvHsWHzeisn
- **Property Scout (host app):** repo, branch and folder to be given by Chris. Assumption to confirm: `STackBox502/louisville-property-scout`.
- **Bad prior attempt:** ChatGPT's merge. Treat it as evidence of what not to do, not as a base, unless the audit shows parts are sound.

## Phase 0: audit (no code changes)
1. **Property Scout:** framework, build and run steps, where it is hosted, data sources and API keys (names only), storage, data model for a property or lot, every screen and button, and what currently works (run it and click through).
2. **ChatGPT's changes:** find the last good commit before the merge attempt. List what was added, removed or broken, with file and line references.
3. **Feature map:** every Planmill feature and every Scout feature, each marked keep, merge or drop, and where it will live in the merged app.
4. **Report back** with the plan, the risks and open questions. Wait for Chris's go-ahead before Phase 1.

## Phase 1: integration rules
- **Property Scout is the shell.** Its navigation, styling and auth stay. Planmill comes in as a module (a "Lot Studio" or "Plans" section), not a second app bolted on.
- **One data model.** A Property record holds:
  - address and ZIP
  - parcel ID
  - zoning, form district and overlays
  - lot outline and size
  - asking price, ARV or sale estimate, and status
  - source links
  A Planmill project references a Property by ID. It never keeps a separate copy that can drift.
- **One store.** Migrate Planmill's browser keys (`planmill-v1`, `planmill-projects-v1`, saved lots and homes) into Scout's store, with a one-time import so nothing Chris already saved is lost.
- **Handoff.** Every Scout property gets an "Open in Planmill" action. It opens or creates the project with the address, parcel, zoning, lot outline and price filled in, then runs the same steps as Build it. Going back keeps both sides in sync.
- **Shared Louisville lookups.** One LOJIC, PVA and FEMA client used by both sides, not two.
- **No secrets in the browser or in git.** If Scout calls paid APIs, keep the keys server-side or with the host's secret store.
- **Publisher plan images are not committed to git.** Keep the `gallery/` scripts, and host the images where Planmill does today or behind the app's private storage.

## Planmill features that must survive (parity checklist)
- [ ] Projects: new, open, duplicate, delete, search; Fill fields from typed details; Restart plan; Clear project
- [ ] Saved references: 39 plans and saved lots, the picker, and in-app galleries (no links out to publisher sites)
- [ ] Real layouts for all 39 plans: multi-floor, mirror, wall drag, room add/remove/resize, resize by sq ft, plan review suggestions
- [ ] Lot studio: LOJIC lookup with fuzzy address match, LDC setback presets (R-E to R-8A, including side-yard totals), fit badges
- [ ] Odd-shaped lots: polygon setbacks, buildable area, Best spot on lot, parcel outline from LOJIC, Flip front
- [ ] Site tools: driveway, landscaping, fences, lights, pool, fixtures; 3D site and house
- [ ] Drawing set (printable), DXF export, lumber takeoff, supplier quotes
- [ ] Lot assistant chat with model picker inside Claude, and the rule-based fallback outside it
- [ ] Autosave, Save/Open project file, cloud sync where the host allows it
- [ ] All Planmill Playwright suites (11) ported and passing

Every Scout feature that works today must still work after the merge.

## Testing and acceptance
- Run Scout's existing tests and Planmill's 11 suites against the merged app.
- Add an end-to-end test: find 6807 Sylvania No 4 Rd in Scout, Open in Planmill, render 680677VR, and get the R-1 "doesn't fit without a variance" result with parcel 114100520271.
- Run a button audit across every screen: no errors, no blocked native dialogs, no unexpected pop-ups.
- Take screenshots of each main screen for Chris to review.

## Delivery
- Work on a new branch in the Scout repo. Commit in small steps with clear messages. No pull request unless Chris asks.
- Final report covers:
  - what was merged and where it lives
  - the parity checklist, ticked
  - which results were verified, and which were not
  - what was dropped, and why
  - what Chris should click first
