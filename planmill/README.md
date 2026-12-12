# Planmill Studio

Use [the local studio guide](STUDIO.md) for this release. Run Start-Planmill.cmd to open port 8797. The following notes describe the upstream version and its original test suite.

# Planmill

Open index.html in a current desktop browser to start. The app and its PDF reader are bundled for offline use. The 39 publisher reference links open external websites.

Use **Save project** in your existing Planmill workspace to download its JSON, then use **Open project** in this copy. Browser storage is local to each browser and origin.

## Projects (added 2026-12-10)

Planmill opens on **Projects**. Each project keeps its own lot, Louisville record, plan, notes and chat; saved lots and saved homes are shared by all projects.

- **New project**, **Duplicate**, **Delete**, and a searchable project list. Switching projects swaps the whole workspace.
- **Tell me about this project** + **Fill fields**: paste something like `6807 Sylvania No 4 Rd 40258, 61 x 284, R-1, asking $38k, build 680677VR` and it fills address, ZIP, lot size, zoning, form district, asking price, plan and the matching saved lot.
- **Choose from saved references** / **Browse saved lots** (also **Saved references** in the header): a picker with photos of all 39 saved homes and every saved lot.
- **Build it**: draws the lot with the zoning's setbacks (or pulls the parcel from LOJIC when only an address is known), renders the plan from its real layout and places it at the front setback, then opens the site plan.
- **Restart plan** removes the house and keeps the lot, record, notes and chat. **Clear project** empties the project. Both ask first in an in-page dialog.
- **Drawings (n)** on any saved plan opens the publisher's renders, photos, elevations and floor plans inside the app (see `gallery/`). Nothing links out to the website.
- Projects save to the browser and, inside Claude, to your account's private storage (`data/users/<you>/`), so they follow you between devices. The app reopens on the last tab you used.
- The Claude viewer refuses `alert`, `confirm`, `prompt` and `print`, so every confirmation uses an in-page dialog, and **Print drawing set** saves a printable HTML file inside Claude (it prints directly when opened elsewhere).

## Lot studio (added 2026-12-10)

The **Lot studio** tab adds Louisville lot intake, saved lots, saved homes and a lot assistant on top of the drawing engine.

- **Lot intake.** Type an address and press *Pull from LOJIC*. The app queries LOJIC Open Data address points (parcel ID, ZIP, zoning, form district, overlays, historic and urban-renewal flags), the PVA parcel polygon (area and an estimated width × depth from the minimum bounding rectangle) and FEMA NFHL (flood zone). *Apply parcel to lot* draws it with Land Development Code setbacks preset by zoning and form district (Table 5.3.1 Neighborhood, Table 5.2.2 Traditional Neighborhood). If the page cannot reach LOJIC directly, it falls back to the Firecrawl connector inside Claude, then to links plus manual entry.
- **Saved lots.** Seeded with the 12 lot references from the Clayton vs Stick comparison and the Lot Deal Packages notes. Click a card to load it; *Save this lot* adds or updates the current lot. Zoning on seeded lots is an assumption unless the source says LOJIC.
- **Saved homes.** All 39 plan studies plus homes you add. *Use footprint* loads the published width and depth into the floor-plan generator; *Add to lot* also places it at the front setback, centered, and opens Lot & site. Fit badges and *Only plans that fit* follow the current buildable rectangle.
- **Lot assistant.** Inside Claude it is Claude itself (model and effort pickers: quick / balanced / deep / match your chat model, or a named model), with page tools that set the lot, zoning, load saved lots, place homes, run the LOJIC lookup and save. Offline or when Claude is not allowed, a rule-based assistant parses the same commands ("lot is 60 x 150, R-5, traditional", "load Sylvania", "which plans fit", "what to verify next").
- **More drawing tools (2026-12-10).** Floor plan: living, bedroom, kitchen (cabinets, upper cabinets, island, refrigerator, range, sink, washer/dryer), bath (tub, shower, toilet, vanity) and lighting (ceiling light, floor lamp, wall sconce), all drawn in the 2D plan and the 3D model. Site: paving (driveway, parking pad, walkway, patio, deck, pool, trash pad), planting (lawn, garden, flower bed, tree, bush, hedge), structures (shed, garage, carport, fence, AC unit, mailbox) and post or path lights, drawn in the 2D site plan, the 3D site view and the site DXF. The assistant can place site objects with `add_site_object`.
- **Render from a reference (2026-12-10).** *Render plan* on any saved home (the 39 studies or ones you add) sets the footprint and derives a ground-floor room list from its beds, square footage, units and notes, then draws it; the layout engine picks the hall orientation and lifts small room weights so every room clears 5 ft. Resize with the −100 / +100 / target sq ft controls or by chat ("bigger by 200 sq ft", "make it 1,400 sq ft", "width 30"); add or remove rooms by chat ("add a closet and a pantry", "remove the dining"); *Review plan* flags small or narrow rooms, missing closet, bath, laundry or pantry and lot coverage. The same actions are Claude tools (`render_home`, `resize_footprint`, `edit_rooms`, `review_plan`). An *Ask the assistant* box sits on the Floor plan tab.
- **Real plan layouts (2026-12-10).** The 39 saved references were digitized from their published floor-plan images into room layouts (`skills/plan-layouts/layouts/*.json`, ±1 ft). *Render plan* and *Add to lot* now draw the real layout: room positions and sizes, exterior, interior and party walls, open-plan boundaries, rule-placed doors and windows, porches and decks, every floor of two- and three-story plans, and both units of a duplex. Card thumbnails show the layout. The room schedule replaces the generator controls while a layout is drawn.
  - **Editing:**
    - Chat or the Claude `edit_layout` tool: "add a closet to bedroom 2", "make the kitchen 2 ft wider", "rename bedroom 3 to office", "remove the pantry", "add an office on the rear", "mirror it", "second floor".
    - Drag any wall with the Select tool.
    - Footprint resize scales the layout.
    - *Save as my plan* keeps an edited version as a new saved home.
    - *Import a layout (JSON)* adds new plans without a rebuild.
    - *Review plan* checks rooms against IRC minimums, bedroom egress walls, closets, baths, laundry, hall width and lot fit.
  - **Odd-shaped lots:**
    - Lot & site takes any polygon, as typed corners or a front, rear and depth trapezoid. The LOJIC parcel outline also works and *Apply parcel to lot* now uses it.
    - Setbacks apply line by line, and the buildable area is shaded.
    - *Best spot on lot* places the real footprint as close to the front setback as it fits.
    - The site DXF exports the parcel polygon and the room footprint.
    - Claude tools: `set_lot_shape`, `find_best_spot`.
  - How to digitize more plans is in `skills/plan-layouts/SKILL.md`.
- Everything autosaves to browser storage and to the project JSON (keys `lots`, `homes`, `chat`, `lotMeta`, `layout`, `customLayouts`).

Sources: LOJIC `LojicSolutions/OpenDataAddresses/0`, `OpenDataPVA/1`; FEMA NFHL layer 28 (unverified from the build environment); LDC tables read from codelibrary.amlegal.com on 2026-12-10. Setbacks are presets, not a zoning determination: confirm with Louisville Metro Planning & Design.

## Deal & budget, Find lots, Cottage study (added 2026-12-12)

- **Deal & budget tab.** Per-project underwriting with the verified formulas from the
  reviewed ledger app: total cost = asking + buyer closing + work + contingency +
  monthly holding x months + financing + sale costs; net profit = resale - total;
  cash invested = pre-sale costs - loan. Blank = unknown, and any unknown keeps the
  totals blank instead of guessing. Work is priced per scope with
  final actual > selected contractor quote > estimate precedence, plus a
  completeness checkbox before totals are shown. The Portfolio panel ranks every
  project by return on cost, return on cash, profit or total cost.
- **Import daily update.** Paste (or load a TXT/MD/CSV/text-PDF) daily brief; lines like
  "asking $85,000", "offer $75k", "quote Framing / Oak Builders $18,000",
  "estimate Roofing $6000", "actual Roofing $5,800", "months 6", "note ...",
  "recommendation ..." update the matching project by address or parcel, unknown
  addresses create a new project, and every change lands in an Updates log with
  old -> new values and a safe undo (later manual edits are kept).
- **Find lots tab.** Live query of LOJIC's Metro Government Properties inventory
  (OpenDataDevelopment layer 17 - the old "for sale" layer 19 was retired by LOJIC).
  Filter by owner text (Landbank / Urban renewal / all) and address, page through
  results, and start a project from a row; the app then pulls the parcel and zoning.
  Labels state plainly that assessed value is not a price and listing is not a
  for-sale offer.
- **Cottage Duplex study.** Projects at 2303 W Chestnut St show the saved interactive
  site study (3D orbit, floor plan, cutaway, site plan, rear parking) in an in-app
  viewer (`cottage/`). Needs the app to be served (artifact or localhost), not the
  single downloaded file.
- **Run it on your computer.** `Start-Planmill.cmd` (Windows) or `./start.sh`
  (Mac/Linux) serves the folder at http://127.0.0.1:8792/ for local-only use with
  galleries and the Cottage viewer working.

## Features

- Generate single-story rectangular concept layouts from a footprint and room brief. Adjust room weights and orientation. Add partitions, doors, windows, furniture and finishes.
- Switch between a 2D plan and a rotatable 3D cutaway or exterior. Export the current model view.
- Enter lot dimensions and setbacks, position the house, model uniform grade, place site objects and export site DXF drawings.
- Import PDF pages and images, calibrate and trace walls, edit endpoints, and save revision notes. Browse 39 individual favorite-plan studies and compare published dimensions with your lot.
- Print concept drawing sets and export floor-plan DXF files.
- Estimate field studs and plates for a generated layout or calibrated wall trace. Export a supplier RFQ and compare returned quotes including delivery and tax.

The simple generator draws a single story on a rectangular footprint. Digitized layouts add multiple floors, notched footprints, duplex units and irregular lots. Elevations and the roof stay schematic. Setbacks are user inputs. Lumber allowances cover wall studs and plates. Reference drawings are manually traced. These are concept-design and budgeting tools.

## Editable source

Edit src/planmill.js, src/lotstudio.js, src/lotshape.js (irregular lots), src/layouts.js (layout engine), src/styles.css and src/index.template.html. Layout data lives in skills/plan-layouts/layouts and is packed into src/layoutdata.js by the build. The template includes PDF.js and worker placeholders. The bundled PDF.js files and license are in src/vendor. Run python build.py to rebuild index.html. The build needs only Python 3.

## Verification

From this folder install the optional test dependencies with python -m pip install -r requirements-test.txt and run python -m playwright install chromium. Start python -m http.server 3187 --bind 127.0.0.1 in this folder. In a second terminal in this folder run:

```
python tests/test.py
python tests/test_studio.py
python tests/check_new.py
python tests/test_site.py
python tests/test_lotstudio.py
python tests/test_tools.py
python tests/test_render.py
python tests/test_layouts.py
python tests/test_projects.py
python tests/test_buttons.py
```

For an already installed Chromium browser, set CHROMIUM_PATH to its executable path. Tests use an included four-page synthetic PDF and create tests/printed-set.pdf.
