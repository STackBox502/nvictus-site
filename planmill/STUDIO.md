# Planmill Studio for localhost

On this Windows build, open **Planmill Studio.exe** in the app folder. Keep it beside the gallery, index.html and engine.js. It checks the start page and opens the browser. Minimize it or close the window to leave it running. Use **Stop** to shut down. After restarting Windows, open the app again. If your projects live in the Codex preview, return to that preview and refresh [your workspace](http://127.0.0.1:8797/). Browser profiles have separate saved projects.

To reproduce the desktop build with Python 3.12 on Windows, run these commands in this directory. The executable contains the local server and Python runtime. The workspace and plans stay in the project folder.

```powershell
python -m pip install PyInstaller==6.22.3
python -m PyInstaller --windowed --onefile --name "Planmill Studio" --distpath . --specpath build --workpath build/temp desktop.pyw
```

Open **Start-Planmill.cmd** on Windows, or run `python studio.py --open` from this folder. Use [127.0.0.1:8797](http://127.0.0.1:8797/) in the same browser profile. The earlier preview on port 8795 and Property Scout use different storage. This copy started from [Claude’s Planmill folder at d1744cd](https://github.com/STackBox502/nvictus-site/tree/d1744cdf62d853cfa1275cd069cebb33eb8dc959/planmill). No cloud sync is required.

## Ask in Projects

Use the project assistant in Projects. Press Enter to send or Shift + Enter for another line. It runs local rules for plan matching and field updates. No hosted language model or paid generation is needed.

- “Compare my vacant lots for a duplex under $45k” screens saved lots and project records using their asking prices. “Why that one?” explains the remaining width and depth. “Which plans fit this lot?” uses the active property.
- “Lot 60 × 145 ft, R-5, form N, asking $35k, ARV $240k” updates the current project. A full different address opens the matching project or starts one. Send one property per message. Use the daily import for multiple properties.
- “Quote framing / Oak Builders $18,500” records a bid for selection in Deal & budget. “Estimate framing $20k” records an estimate. “What's missing?” checks the project and resale inputs. Undo update is available immediately after a field change, until another edit or reload.

The assistant checks saved dimensions first. It sends a missing lot's address or parcel ID to LOJIC for a matching boundary. Mapped width and depth are estimates along the oriented parcel box. Check the street edge, zoning, setbacks and survey before relying on a result. Area alone cannot establish a fit. The comparison uses conservative footprint rectangles with known porch extents and separately flags a required quarter turn. A result is a starting point for design review. It does not establish approval, takeoff quantities or financial feasibility.

## Place a saved house

Use **Project chat** from any work tab. Try “Here is 4128 Wilshire Ave”, then “Why that one?” or “Place best duplex plan on 4128 Wilshire Ave”. A named lot needs a unique match. The table and plan picker use the published dimensions and known porch extents. Check the final position separately after turning or editing.

**Plan on lot** shows original gallery images, with the publisher floor sheet over the lot. Use **Show trace** for the footprint used in site calculations. Image borders, sheet margins and room labels cannot establish a setback. **Reset plan** removes the design. **Reset project** also clears the active property's lot, chat, notes, quotes and budget after confirmation. The shared library and separate saved files and renders stay available.

Use **Special render** for custom work or contractor review. Inspect the original and the design notes before requesting an AI image. The optional 3D studio and AI workflow are separate from browsing the reference library. See the [review skill](skills/planmill-reference-review/SKILL.md) and [design notes and source index](src/visual.js).

**Lumber takeoff** and **Special render** link to the publisher's page and verified designer sample where available. These links use the internet. The source index records 31 home pages pointing to 10 distinct example sets. The other eight have no confirmed sample link. Never assume an example matches the selected design. Obtain dimensioned drawings for the correct plan, options and revision. The supplier request for catalog designs asks for an independent takeoff.

**Read WM example** opens the 15-sheet guide. This computer has the original PDF in the private library at `private/library/plan/WM-SAMPLE/Plan/WM-Sample.pdf`. A new checkout includes the notes only. The reader checks the file digest before displaying any sheets. Reading view hides the optional watermark layer while retaining a fixed sample warning. **Show original** restores the layer. The file stays unchanged. The Claude app copy also carries this PDF (owner-only), so the guide opens there too.

## Try a design

1. In Projects, choose **Explore Sylvania in 3D** to inspect the included study. **Back to Projects** closes the viewer. With an existing Planmill JSON file, **Open project** imports a separate copy. Existing folders and records on other ports are left alone.
2. Pick a saved lot or enter a project address. Choosing a different property preserves the earlier workspace. Enter width and depth in feet or use **Pull lot from LOJIC**. A lot with only an area cannot provide a scaled boundary. Verify street orientation, setbacks and the recorded source. The mapped Sylvania study differs from its original nominal lot entry.
3. Choose a home and use **Place on lot** for the site plan. **Special 3D studio** opens a local preview on demand. Switch between designs, drag to orbit, use Street or Rear, zoom out to Lot, or use Overhead with a Cutaway floor. On narrow screens scroll the controls below the model. Choose a finish, roof or placement. Use **Plan on lot** to add driveway, parking, trees, fencing, patio and other objects, and **Lock lot** when the placement is final. **Save render** in the studio stores a picture under the project's **Special render** tab.
4. **Save design to project** applies the current design, floor geometry, placement, setbacks and display choices. Leaving without saving discards the preview edits. Duplicate the project first if both versions need independent saved budgets. The displayed budget stays fixed when comparing designs. Change actual scopes and quotes in **Deal & budget**.
5. **My files** saves reference images, PDF drawings and self-contained GLB files under this property or the shared design. Inspect a GLB as a standalone reference. Reference photos are available beside the model. Photos and PDFs do not supply measured geometry. The original Cottage viewer is a local reference for 2303 W Chestnut, parcel 001C01000000, plan 52401WM. It does not require ChatGPT Sites.

## Read the result

The studio badge states the roof basis: **roof matched to elevations** (680677VR), **roof ridge from plan** (the traced layout has attic knee-wall strips along two opposite walls, which fixes the ridge direction, as on 430823SNG) or **concept roof**. Only ridge direction is read from the plan; pitch and heights stay unverified. The general model uses digitized layouts or a conceptual room arrangement for a custom footprint. Openings, roof shapes, 10 ft level spacing, finishes, street and surrounding trees are illustrative. Elevations and material details from publisher images are not reconstructed automatically. Visually check against the reference gallery. No construction quantities or financial estimates come from the 3D renderer.

The green overlay and footprint check use the same parcel and clearance grid. A fit is a geometric test. It does not establish legal permission, surveyed boundaries or buildability. The 28 × 47 ft Sylvania ranch crosses the saved R-1 setbacks. The 15 ft right-yard scenario is hypothetical and still flags a porch or deck.

## Floor plan

The first draw runs after the saved-layout engine loads. A plan with a digitized floor uses its stored room rectangles, floor selection, rotation and mirror state. A generated sketch uses a separate hall-direction control. If a new plan was selected but another drawing is still loaded, use **Load floor plan** to replace it deliberately.

- Use **Compare drawing** to see the original next to the editable drawing. Choose **Align with model** after turning or mirroring. Use **Enlarge plan** for narrow screens. The front label follows the house. The floor tab's **3D model** button opens that floor in an overhead cutaway.
- Select a room or a row in **Room dimensions**. Choose the shared wall and enter the intended new size in feet and inches. Review the neighboring rooms before applying. Use **Move wall** to drag a shared interior boundary in 3-inch increments. **Undo dimensions** restores the most recent dimension change while still in that editing session.
- **Apply footprint** uses decimal feet across and down the drawing. It scales the whole drawing, including porches. **Rotate 90°** turns the house on the parcel. **Original orientation** resets rotation and mirroring, keeping the active dimensions.
- Sylvania room labels were transcribed from gallery item 06. The original labels, including the 13 by 11 ft bedroom labels, differ from some centerline measurements. The two small linen closets have no separate traced outlines. Interior door symbols and hall openings are schematic. Confirm all wall runs against the dimensioned plans before pricing.

## Elevation review and pricing

The **680677VR** study uses the [publisher’s ranch](https://www.architecturaldesigns.com/house-plans/traditional-3-bedroom-ranch-house-plan-with-inviting-front-porch-680677vr). The saved exterior, four elevations and first-floor image are gallery items 01 through 06. The intact layout has a main front-to-back ridge, centered gabled porch and lower rear gable. Opening positions, trim and vertical proportions are visual approximations. The digitized plan reports ±1 ft. Model proportions cannot establish pitch, heights, roof area, lumber lengths, bearing or setbacks. The porch sits beyond the 28 × 47 ft main footprint. The source drawing and the digitized porch center differ by about half a foot. The study centers the visible porch. Setback checks cover both possible positions. Original CAD coordinates remain unchanged.

1. In the exterior view choose **Compare elevations**. Switch sides and select a local reference photo or drawing. **Overlay** aligns the four saved 680677VR elevations by wall edges and grade. Inspect the roof outline, ridge steps, wall openings and porch. Other plans and images support side-by-side comparison. Photographs do not supply construction dimensions.
2. Record a mismatch or visual review for each side, close the comparison and choose **Save design to project**. Check again after design edits. Inspect current attachments separately. Review status describes the file seen at the time and does not certify later file replacements.
3. Under **Check roof clearance**, enter a documented maximum horizontal projection in inches and the drawing revision. The dashed rectangle encloses the saved footprint and porches plus that allowance. It is a conservative grid test and excludes steps. **Fit walls** considers the main footprint only. Verify the actual roof perimeter, lot survey, setbacks and permitted projections separately.
4. **Contractor sheet** downloads a standalone HTML file with the four current views, discrepancy notes and study revision. Open in a browser to print. The supplier CSV requests an independent wall takeoff for this ranch. The publisher lists 2×6 exterior framing and this app uses one stock setting across wall runs. Do not order from the budget allowance. Attach the current dimensioned drawing set, roof plan, structural details and opening schedule separately. No files are sent automatically.

## Keep your work

Use **Backup & restore → Download complete backup**. Keep the ZIP private. Projects, selected designs, budgets, daily updates, plan library, private files, saved renders and local publisher cache are included. Saved renders return to their projects on restore; a render already in this browser is not added twice. Restore replaces the browser workspace only after confirmation and preserves newer private files. **Save project** downloads a single project JSON and excludes the separate file library. Browser storage can be cleared, so keep a separate ZIP before changing machines or browsers. Uploads are limited to 40 MB each. Restore supports archives up to 600 MB uncompressed and a 12 MB workspace document. Use only trusted local project files.

The publisher images in `plans/` and personal files in `private/` are ignored by Git. On another machine restore a complete backup or run `python gallery/recover.py` on Windows with curl.exe to rebuild the private cache from the supplied URLs while they remain available. Do not publish the private gallery.

## Optional AI concept

The 3D viewer works without a paid account. The separate AI feature requires a [Higgsfield CLI](https://github.com/higgsfield-ai/cli/releases/tag/v1.2.3) workspace. The verified Windows CLI is installed locally under `private/tools/hf.exe` and excluded from Git. If you choose to enable generation, sign in and select your workspace using the [official CLI](https://github.com/higgsfield-ai/cli/blob/main/README.md) in PowerShell from this folder.

```powershell
.\private\tools\hf.exe auth login
.\private\tools\hf.exe workspace list
.\private\tools\hf.exe workspace set YOUR_WORKSPACE_ID
```

In a WebGL browser, **AI concept** previews the frame and editable prompt. **Send frame for credit quote** sends that frame and prompt to Higgsfield. Review the quoted price before accepting a generation. Quotes expire in five minutes. If a request is interrupted, check your Higgsfield history before retrying. Generated results are illustrative. Live provider quoting and generation remain unverified because the CLI requires sign-in. No credits were spent on tests.

## Build and checks

The compiled viewer and page are included. Rebuild from source with Node, npm and Python.

```powershell
npm.cmd install --no-save --no-package-lock three@0.175.0 esbuild@0.25.5
.\node_modules\.bin\esbuild.cmd src/engine.mjs --bundle --minify --format=esm --outfile=engine.js
python build.py
python studio.py
```

With Playwright and its Chromium available, run `node tests/workflow.cjs` and `node tests/properties.cjs` in a separate shell. The workflow intentionally blocks engine.js once to check recovery. `node tests/studio.cjs` saves visual checks in a work directory. Run `node tests/library.cjs` against a disposable copy served on port 8798 because it adds sample uploads. Run `python tests/local_storage.py` to check private file recovery and the one-use quote control with a simulated CLI.

The local review exercised all 39 catalog choices, a custom home, all 296 full gallery images, the two saved Sylvania setback scenarios, phone-width controls, the original Cottage views, switching projects, a selected contractor quote, a revised acquisition price, backup and restore, and a failed viewer load. The test's revised total was $179,000 against $240,000 resale. Profit was $61,000 and return on cost was 34.08%. Live LOJIC/FEMA responses, physical phones, paid AI jobs and the legacy Python suite were not verified in this release.
