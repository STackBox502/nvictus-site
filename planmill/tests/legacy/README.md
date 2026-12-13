# Retired Python suites

These 11 suites were written for the Planmill screens before the Planmill Studio redesign: chat moved into Projects, the WebGL studio replaced the SVG model, Floor plan and Lot & site became **Plan on lot**, and Sylvania moved to the LOJIC outline. On 2026-12-13 every one of them failed against commit df58a0e. Each failure was a missing or renamed element, or an old expected value. None pointed to a broken feature. They are kept here for reference and are not part of the test run.

| Retired file | What it covered | Covered now by |
|---|---|---|
| check_new.py | Printed drawing set to PDF and page checks | coverage-gaps.cjs (drawing set renders, print path checks for the Claude viewer). Not covered: PDF page content |
| test.py | Drawing tab basics, footprint entry | floor.cjs, properties.cjs |
| test_buttons.py | Every visible button clicked once; no alert/confirm/prompt/print | coverage-gaps.cjs (static scan plus a runtime dialog trap). Not covered: a click on every button |
| test_invest.py | Deal math, quotes, daily import and undo, Find lots on a fixtured LOJIC layer 17, Cottage card | workflow.cjs, assistant.cjs, coverage-gaps.cjs (Find lots), studio.cjs (Cottage views) |
| test_layouts.py | Digitized layouts, edits, floors, mirror, wall drag, odd lots, drawing set | floor.cjs, floor-library.cjs, catalog-placement.cjs, coverage-gaps.cjs |
| test_lotstudio.py | LOJIC lookup on fixtures, saved lots, Sylvania 60 × 270 | parcels.cjs, reference-first.cjs. The 60 × 270 value is intentionally gone (now 61.1 × 284.3 from LOJIC) |
| test_projects.py | Projects: create, fill, pick references, build, restart, clear, duplicate, delete, persist | properties.cjs, reference-first.cjs (reset), coverage-gaps.cjs (duplicate, delete) |
| test_render.py | Generator for homes without a digitized layout | floor-library.cjs (generator) |
| test_site.py | Site objects by click, 3D site, slope, CAD export, undo | coverage-gaps.cjs (place and undo), studio.cjs (3D site, lot view). Not covered: site DXF content |
| test_studio.py | Drawing tools (Wall lengths, etc.) | floor-library.cjs, floor.cjs |
| test_tools.py | Fixture, lighting and site-object tools | floor-library.cjs (furniture), coverage-gaps.cjs (site objects) |

Remaining gaps worth a future test: content of the printed PDF, content of the site DXF, and a full every-button sweep on the new screens.
