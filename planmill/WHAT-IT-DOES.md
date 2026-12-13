# Planmill: what it does

Planmill checks whether a house plan fits a Louisville lot, then draws the floor plan, site plan, 3D view, drawing set and lumber takeoff. It is one HTML file. It runs inside Claude as an app, or in any browser.

Live app: https://claude.ai/artifact/Eff1GztjRobdvHsWHzeisn

## How you use it

1. **Projects.** Start or open a project. Type the deal in plain words, for example `6807 Sylvania No 4 Rd 40258, 61 x 284, R-1, asking $38k, build 680677VR`, and press **Fill fields**. It fills in the address, ZIP, lot size, zoning, price, plan, and the matching saved lot.
2. **Pick references.** Choose from 39 saved house plans and 12 saved lots. Each plan shows the publisher's photos, renders, elevations and floor plans inside the app.
3. **Build it.** Planmill does three things:
   - Draws the lot with that zoning's setbacks. If you only gave an address, it pulls the parcel from LOJIC first.
   - Draws the plan's real room layout.
   - Places the house as close to the front setback as it fits, then tells you whether it fits.
4. **Change it.** Ask in plain words: "bigger by 200 sq ft", "add a closet to bedroom 2", "make the kitchen 2 ft wider", "mirror it". You can also drag walls.
5. **Hand it off.** Export the drawing set (printable), a DXF for CAD, the lumber takeoff and supplier quote requests, or the project file.

## Tabs

| Tab | What it does |
|---|---|
| Projects | Project list, intake form, Fill fields, saved references, Build it, Restart plan, Clear project |
| Deal & budget | Underwriting per project: asking, resale, closing, contingency, holding, financing, loan. Work priced by scope with actual > selected quote > estimate. Portfolio ranking across projects, daily-update import with change log and undo |
| 3D render | Works on the locked lot. Checklist (lot, plan, lock, setback fit), opens the 3D studio, and keeps every render you save for this project (view, download, delete). Renders are stored in this browser |
| Find lots | Live LOJIC inventory of government-owned parcels (Landbank, urban renewal, all Metro). Start a project from a row and the app pulls parcel + zoning |
| Plan on lot | The house on its lot in one place. Top: lot outline including odd shapes, setbacks on every side, buildable area, best placement, driveway, landscaping, fences, lights, pool, DXF, with a house close-up for long lots and **Lock lot**. Below: the real floor plan of the saved home, room editor, wall drag, floors, mirror, chat edits, fixtures |
| Lot studio | Saved lots and homes with fit badges, LOJIC lookup (parcel, zoning, form district, overlays), Louisville zoning setback presets, lot assistant chat (Claude inside the app, with a model picker) |
| Design references | Import plan PDFs, trace them, calibrate scale, and review the 39 plan studies |
| Drawing set | Concept sheets: plans per floor, elevations, site plan. Printable |
| Lumber takeoff | Studs, plates and headers from the wall layout, with waste % and 2×4/2×6 options |
| Supplier quotes | Request-for-quote sheet and side-by-side bid comparison |

## Louisville data

- **LOJIC Open Data** (address points and parcels): parcel ID, zoning, form district, overlays, historic district, parcel outline, council and fire district.
- **Louisville zoning code (LDC) Table 5.3.1** setbacks and side-yard totals for R-E through R-8A, checked 12/10/2026. Seeded lot zoning is your working assumption unless its source says LOJIC.
- **FEMA flood**: *Pull from LOJIC* also asks FEMA's flood map service for the zone at the address point (waits up to 20 seconds; inside Claude it retries through the Firecrawl connector). If FEMA does not answer, the record says "Not checked" and you use the FEMA map link. The automated check has not been confirmed from the build environment, which cannot reach FEMA.
- **Metro Government Properties inventory** (LOJIC layer 17, PVA-derived): parcel, address, acreage, owner text, assessed value. Assessed value is not a price, and being listed is ownership, not a for-sale offer; the retired "for sale" layer no longer exists, so confirm availability with Louisville Metro / the Landbank.

## Where your work is saved

- **Browser:** autosaves every change.
- **Claude account (inside Claude):** each project is stored privately to you and should follow you between devices.
- **Save project / Open project:** a JSON file you keep yourself.

## Limits

- **Room layouts:** single rectangular rooms on a grid. Doors and windows are placed by rule, not copied from each publisher drawing.
- **Roofs and 3D:** schematic, not photoreal renders.
- **Code review:** setbacks are checked. Height, lot coverage under infill rules (LDC 5.1.12), porch encroachment and variances are flagged for you to confirm with Planning & Design.
- **Deal figures:** the formulas are verified; the inputs are yours. Unknowns stay blank on purpose.
- **Cottage Duplex study:** shows on 2303 W Chestnut St projects; needs the app served (Claude artifact or Start-Planmill localhost), not the single downloaded file.
- **Publisher images:** stored only in the private Claude app. They are not in this code package or in git. The `gallery/` scripts rebuild them.

## Files in this package

| Path | What it is |
|---|---|
| `index.html` | The built app: open it in a browser. Works offline, except LOJIC, Claude chat and gallery images |
| `src/planmill.js` | Core: floor plan generator, geometry, 3D, drawing set, takeoff, quotes, design references, site tools |
| `src/lotstudio.js` | Lot studio: saved lots and homes, LOJIC lookup, LDC presets, fit checks, lot assistant and Claude tool calls |
| `src/layouts.js` | Real-layout engine for the 39 saved plans: walls, doors, windows, room edits, wall drag, floors, mirror |
| `src/lotshape.js` | Odd-shaped lots: polygon setbacks, buildable mask, best placement, parcel outline from LOJIC |
| `src/projects.js` | Projects space, Fill fields parser, reference picker, plan gallery, in-page dialogs, cloud sync |
| `src/layoutdata.js`, `src/gallerydata.js` | Generated data: plan layouts and gallery list. Do not edit; `build.py` writes them |
| `src/index.template.html`, `src/styles.css` | Page structure and styles |
| `src/vendor/` | PDF.js, for importing plan PDFs (Apache 2.0) |
| `skills/plan-layouts/` | The plan-layout "skill": format guide, 39 digitized layouts, validator |
| `gallery/` | Gallery image list, download and resize scripts, manifest |
| `lot-studies/6807-sylvania-no-4/` | Sylvania site sheet, plan and 3D images, and two project files (R-1 as zoned, and with a variance) |
| `tests/` | 11 Playwright test suites |
| `build.py` | Rebuilds `index.html` from `src/` |

## Rebuild and test

```bash
python3 build.py
```

```bash
python3 -m http.server 3187
```

Then, in a second terminal:

```bash
python3 tests/test_projects.py
```

The tests need Python Playwright and Chromium (set `CHROMIUM_PATH` if Chromium is already installed). The full list of test files is in `README.md`.
