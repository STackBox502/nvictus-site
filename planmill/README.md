# Planmill

Open index.html in a current desktop browser to start. The app and its PDF reader are bundled for offline use. The 39 publisher reference links open external websites.

Use **Save project** in your existing Planmill workspace to download its JSON, then use **Open project** in this copy. Browser storage is local to each browser and origin.

## Lot studio (added 2026-12-10)

The **Lot studio** tab adds Louisville lot intake, saved lots, saved homes and a lot assistant on top of the drawing engine.

- **Lot intake.** Type an address and press *Pull from LOJIC*. The app queries LOJIC Open Data address points (parcel ID, ZIP, zoning, form district, overlays, historic and urban-renewal flags), the PVA parcel polygon (area and an estimated width × depth from the minimum bounding rectangle) and FEMA NFHL (flood zone). *Apply parcel to lot* draws it with Land Development Code setbacks preset by zoning and form district (Table 5.3.1 Neighborhood, Table 5.2.2 Traditional Neighborhood). If the page cannot reach LOJIC directly, it falls back to the Firecrawl connector inside Claude, then to links plus manual entry.
- **Saved lots.** Seeded with the 12 lot references from the Clayton vs Stick comparison and the Lot Deal Packages notes. Click a card to load it; *Save this lot* adds or updates the current lot. Zoning on seeded lots is an assumption unless the source says LOJIC.
- **Saved homes.** All 39 plan studies plus homes you add. *Use footprint* loads the published width and depth into the floor-plan generator; *Add to lot* also places it at the front setback, centered, and opens Lot & site. Fit badges and *Only plans that fit* follow the current buildable rectangle.
- **Lot assistant.** Inside Claude it is Claude itself (model and effort pickers: quick / balanced / deep / match your chat model, or a named model), with page tools that set the lot, zoning, load saved lots, place homes, run the LOJIC lookup and save. Offline or when Claude is not allowed, a rule-based assistant parses the same commands ("lot is 60 x 150, R-5, traditional", "load Sylvania", "which plans fit", "what to verify next").
- **More drawing tools (2026-12-10).** Floor plan: living, bedroom, kitchen (cabinets, upper cabinets, island, refrigerator, range, sink, washer/dryer), bath (tub, shower, toilet, vanity) and lighting (ceiling light, floor lamp, wall sconce), all drawn in the 2D plan and the 3D model. Site: paving (driveway, parking pad, walkway, patio, deck, pool, trash pad), planting (lawn, garden, flower bed, tree, bush, hedge), structures (shed, garage, carport, fence, AC unit, mailbox) and post or path lights, drawn in the 2D site plan, the 3D site view and the site DXF. The assistant can place site objects with `add_site_object`.
- **Render from a reference (2026-12-10).** *Render plan* on any saved home (the 39 studies or ones you add) sets the footprint and derives a ground-floor room list from its beds, square footage, units and notes, then draws it; the layout engine picks the hall orientation and lifts small room weights so every room clears 5 ft. Resize with the −100 / +100 / target sq ft controls or by chat ("bigger by 200 sq ft", "make it 1,400 sq ft", "width 30"); add or remove rooms by chat ("add a closet and a pantry", "remove the dining"); *Review plan* flags small or narrow rooms, missing closet, bath, laundry or pantry and lot coverage. The same actions are Claude tools (`render_home`, `resize_footprint`, `edit_rooms`, `review_plan`). An *Ask the assistant* box sits on the Floor plan tab.
- Everything autosaves to browser storage and to the project JSON (keys `lots`, `homes`, `chat`, `lotMeta`).

Sources: LOJIC `LojicSolutions/OpenDataAddresses/0`, `OpenDataPVA/1`; FEMA NFHL layer 28 (unverified from the build environment); LDC tables read from codelibrary.amlegal.com on 2026-12-10. Setbacks are presets, not a zoning determination: confirm with Louisville Metro Planning & Design.

## Features

- Generate single-story rectangular concept layouts from a footprint and room brief. Adjust room weights and orientation. Add partitions, doors, windows, furniture and finishes.
- Switch between a 2D plan and a rotatable 3D cutaway or exterior. Export the current model view.
- Enter lot dimensions and setbacks, position the house, model uniform grade, place site objects and export site DXF drawings.
- Import PDF pages and images, calibrate and trace walls, edit endpoints, and save revision notes. Browse 39 individual favorite-plan studies and compare published dimensions with your lot.
- Print concept drawing sets and export floor-plan DXF files.
- Estimate field studs and plates for a generated layout or calibrated wall trace. Export a supplier RFQ and compare returned quotes including delivery and tax.

The drawing engine supports a single story, a rectangular lot and a schematic gable roof. Setbacks are user inputs. Lumber allowances cover wall studs and plates. Reference drawings are manually traced. These are concept-design and budgeting tools.

## Editable source

Edit src/planmill.js, src/lotstudio.js, src/styles.css and src/index.template.html. The template includes PDF.js and worker placeholders. The bundled PDF.js files and license are in src/vendor. Run python build.py to rebuild index.html. The build needs only Python 3.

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
```

For an already installed Chromium browser, set CHROMIUM_PATH to its executable path. Tests use an included four-page synthetic PDF and create tests/printed-set.pdf.
