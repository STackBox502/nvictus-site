---
name: planmill-reference-review
description: Check a Planmill home against its local publisher drawings before parcel placement, custom rendering, or a preliminary supplier request. Use for saved plan matching, orientation and roof discrepancies, or bid evidence checks.
---

# Review a saved home

Work from the Planmill folder. Run `python skills/planmill-reference-review/scripts/check_sources.py` for the full collection or append a plan ID for one design. Read the corresponding entry in `src/visual.js`. The notes describe visible features only. A missing local image means the visual check is still outstanding. Keep the user's original sheets and files private.

## Lot and drawing

- Resolve a single property and revision. Use the saved outline and setbacks first. Treat LOJIC frontage and orientation as estimates until confirmed. A street name alone can match several parcels.
- Match the catalog ID, original sheet and level to `skills/plan-layouts/layouts/<id>.json`. Compare labeled dimensions with the trace, including porch and deck extents. Some printed dimensions cover projections and some cover just the walls. If they disagree, report both. Do not add a porch twice or silently squeeze a home to fit.
- Face the street toward the bottom. Apply the sheet correction before project rotation and mirror. The 67838MG source sheet needs a counterclockwise quarter turn. Compare both stair locations. Check front and rear, left and right, and mirrored unit entrances. Never read feet from the image margin.
- Report the lot, plan ID, all four setback values and their source, candidate envelope, direction, limiting clearance, flags and any missing measurements. Try the original orientation first. Flag a turn explicitly. Screen mapped outlines with the actual setback grid, including projections. An apparent fit does not establish approval.
- Keep original views available when a study conflicts. Never substitute the generator or change the lot automatically. Only place a selected plan at its actual dimensions. Keep locks, project-specific edits and prices intact.

## Special render

**Subject** — use the original exterior, floor sheets and each available elevation of this exact plan. Identify ridge direction, roof returns, windows, porch, stairs and doors. Check whether a roof covers each outdoor area.

**Environment** — preserve parcel shape, setbacks, house location, neighboring context and grade evidence. Keep unsupported site details conceptual.

**Camera** — compare orthogonal front, rear, left, right and overhead views first. Watch for a swapped elevation, mirrored unit or hidden roof behind a parapet.

**Sequence** — inspect the saved images, compare the trace, verify the placement, then open the optional studio. Keep a mismatched or edited version labeled. Request a separate provider quote only when requested. Use the actual approved view and disclose what gets uploaded. Never infer a new roof pitch or framing dimension from a photograph.

## Lumber review

The WM sample shows a sheet sequence. Its title block does not identify the active design. Read `src/sample.js` for the 15-page checklist. Match the project ID, revision, options, sections and schedules before attaching quantities. Separate levels, exterior and interior walls, garage, stairs, decks, roof and connection hardware. Record page and unit with each count. Separate estimates, bid prices and actuals. Ask for independent takeoff where evidence is insufficient. A roof concept or sample drawing cannot supply a material schedule.

Test the app with `tests/reference-first.cjs`, `tests/assistant.cjs`, `tests/parcels.cjs` and the relevant geometry suite. A successful load alone does not verify a design.
