# Codex handoff: Planmill Studio, next round

> **Status 2026-12-13: Claude completed these tasks on `claude/planmill-studio-review` after merging `codex/planmill-reference-first-68b7a61` (df58a0e). Do not repeat them.**
> 1. Renders in backup: done (studio.py, library.js, render.js); tested by tests/lock-renders.cjs.
> 2. Lock respected in the studio: Codex had done it in df58a0e. Claude added a test and greyed-out styling for the disabled controls.
> 3. "House" label overlap: Codex had fixed it in df58a0e (the label is skipped when a saved layout is drawn).
> 4. Roofs: the ridge direction is read from traced attic knee-wall strips (430823SNG now matches its front elevation). The badge says matched / ridge from plan / concept. Pitch is still unverified.
> 5. Legacy Python suites: moved to tests/legacy with a coverage map. Gaps are ported into tests/coverage-gaps.cjs.
> 6. Flood: hazards.fema.gov was blocked from Claude's environment and no public LOJIC flood layer exists (MSD needs a token). The app shows "Flood: not checked" with a FEMA map link. Still to confirm on a normal network.

Planmill Studio has been updated by Claude. Pull the latest version from this GitHub branch and use it as the new working baseline.

Repository: https://github.com/STackBox502/nvictus-site
Branch: claude/planmill-studio-review
Folder: /planmill
Verified commit: 65c5055be15297293ed9bb3d73a6346d6a294f26

This branch is your codex/planmill-studio-4682a86 (50b7a68) plus four Claude commits. Run `git log 50b7a68..65c5055` and `git diff 50b7a68 65c5055 -- planmill` to see exactly what changed. Read planmill/STUDIO.md and planmill/WHAT-IT-DOES.md before making changes. planmill/MERGE-PROMPT.md is out of date: Planmill is the main app, not a module inside Property Scout.

## What changed since your last version

1. **Plan on lot tab.** "Floor plan" and "Lot & site" are merged into one tab (`data-page=drawing`). The site plan is on top and the floor plan is below. On long lots the site plan zooms to the house automatically (House close-up / Whole lot button). **Lock lot** freezes the lot size, setbacks and house position (`s.project.locked`).
2. **3D render tab** (`data-page=render`, new files `src/render.js` and `src/render.css`). It shows a checklist (lot, plan, lock, setback fit) and opens the 3D studio. It also keeps renders saved per project in IndexedDB `planmill-renders`, each with View, Download and Delete.
3. **Save render** action in the studio (`src/studio.js`). It stores `engine.capture()` under the current project.
4. **3D engine fixes** (`src/engine.mjs`, rebuilt into `engine.js`):
   - Open decks and patios get no roof, posts or steps.
   - The dark band between floors is now wall-colored trim.
   - One-story bump-outs get a shed or gable roof instead of a flat cap.
   - The ridge direction is chosen per roof section, so gables no longer all face the street.
   - All 39 designs were checked with zero page errors.
5. **Sylvania saved lot** is on the LOJIC outline (61.1 × 284.3 ft, zoned R-1). About 16 ft of width is buildable, so a 28 ft house needs a side-yard variance.
6. **Claude routing.** Inside the Claude artifact, open questions in the project assistant go to Claude (`sampleFn` / `askClaude`) with the project record attached. Local rules still answer fill-fields, match-lots and what's-missing.
7. **Room report** lists both parts of an L-shaped room.

## Rules

1. Preserve everything already in this version. Do not overwrite it with an older one.
2. Keep the app running locally on port 8797 (`python studio.py --port 8797`, or `Start-Planmill.cmd`).
3. Preserve existing saved projects, renders and private references. Publisher plan images (`plans/`) and `private/` stay out of git.
4. Never invent property information, measurements, construction quantities or financial figures. If a value is unknown, leave it blank and say so.
5. Keep reference plans, floor plans, 3D geometry, lot placement and quotes consistent with each other.
6. The project assistant stays the primary conversational interface. Do not break the Claude routing in `src/assistant.js` and `src/lotstudio.js`: the app also runs as a Claude artifact.
7. Work on a new branch based on 65c5055. Do not merge into main and do not deploy publicly.
8. Edit `src/`, then run `python build.py`. Rebuild `engine.js` with `esbuild src/engine.mjs --bundle --minify --format=esm --outfile=engine.js` (three@0.175.0). Never hand-edit `index.html` or `engine.js`. After building, restore `src/layoutdata.js` and `src/gallerydata.js` with `git checkout` if the build rewrote them.
9. Keep line endings as they are: `index.html`, `src/index.template.html`, `src/planmill.js`, `src/projects.js` and `src/lotstudio.js` are CRLF.
10. Test before pushing. All of these must pass:
    - `plan-edits`, `workflow`, `properties`, `assistant`, `floor`, `floor-library`, `elevations`, `parcels` and `studio` in `tests/*.cjs`, against port 8797.
    - `library.cjs`, against a second copy on another port.
    - `tests/local_storage.py`.
    - `tests/test_desktop_server.py`.

## Tasks, in order

First run the app, run every suite and confirm you have commit 65c5055. Report anything that fails before you change code.

1. **Renders in backup.** Include the project's saved renders (IndexedDB `planmill-renders`) in Backup and in Restore, keyed by project id. Restoring must not duplicate renders that already exist.
2. **Lock respected in the 3D studio.** When a project's lot is locked, the studio's placement and setback controls must not move the house or change the lot. Show "Lot locked" with a link back to Plan on lot. Add a test.
3. **Site plan label overlap.** In the house close-up, the "House" label sits on top of the room outlines. Hide it when room cells are drawn, or move it outside the footprint. Check this on 6807 Sylvania + 680677VR and on 6313 Utica Rd + 430823SNG.
4. **Elevation-matched roofs.** Only 680677VR has a roof matched to its published elevations. For other plans whose publisher elevation images are in `plans/<id>/`, add matched roof data the same way, starting with 430823SNG. Mark each plan as "matched" or "concept" in the studio. Do not guess pitches you cannot read from a drawing: leave those plans as "concept".
5. **Legacy Python suites.** These 11 files target the old UI and fail: `check_new.py`, `test.py`, `test_buttons.py`, `test_invest.py`, `test_layouts.py`, `test_lotstudio.py`, `test_projects.py`, `test_render.py`, `test_site.py`, `test_studio.py` and `test_tools.py`. `local_storage.py` and `test_desktop_server.py` still pass; keep them. For each one, list what it covered and whether a `.cjs` suite already covers it. Port any uncovered checks into `.cjs`, then retire the old files with a note in the README. Do not delete a file without that list.
6. **Flood zone.** Confirm the FEMA flood lookup works from a normal network. It could not be reached from Claude's test environment. If it fails, show a clear "flood zone not checked" status instead of a blank.

## Deliverable

- Push to a new branch and give me its name and commit.
- Give me a short report covering:
  - What changed.
  - Every suite's result, copied from the test output.
  - Screenshots of Plan on lot, the 3D render tab and one 3D studio view.
  - What you could not verify and why.
