---
name: plan-layouts
description: Digitize a published house floor plan (plan-set PDF, listing image or sketch) into Planmill's room-layout JSON, check it, and load it into the app so it renders the real layout, edits it and fits it on odd-shaped Louisville lots with setbacks. Use when adding a new saved home, fixing a layout that draws wrong, or explaining how the 39 saved references were captured.
---

# Plan layouts

Planmill draws a saved home from its real room layout, not from a room list. Each layout is one JSON file in `layouts/`, named by the plan ID used in Saved homes. `build.py` packs every file into `src/layoutdata.js` (`LAYOUTS`). The 39 references in `layouts/` were digitized from the publishers' floor-plan images. Their dimensions are good to about ±1 ft (67838MG ±1.5 ft). Use the seller's construction set for anything that gets built.

## How a plan sheet reads

These conventions hold for the sample plan set and for every saved reference:

- **Overall dimension strings** run along the outside of the plan, usually width across the top or bottom and depth down one side. They give the conditioned footprint. Porches and decks are often called out separately ("47'-0" + 6' Porch").
- **Room labels** read `NAME` over `w x d` in feet: "BEDROOM #2 / 13 x 11", "KITCHEN 11 x 16". The first number is the left-right size as drawn and the second is top-bottom. Use the label sizes, then close the remaining gaps with the dimension strings.
- **Abbreviations:** CLO closet, W.I.C. walk-in closet, LNDRY or W/D laundry, PAN pantry, L linen, PDR powder room, M. BATH primary bath, UTL utility, MECH or WH mechanical or water heater, DN or UP stairs.
- **Porches and decks** are shaded or hatched and sit outside the heavy exterior wall line. They are not conditioned area.
- **Multi-story sets** have one sheet per floor ("First floor", "Second floor"). Stairs appear on both floors in the same place. Open-to-below areas show as a dashed outline.
- **Duplexes** are usually drawn as two mirrored units on either side of a heavy party wall. Digitize one unit and mirror it.
- The wall sections, roof plan, elevations and foundation sheets do not change the layout JSON. Planmill builds its own schematic elevations, roof and section from the footprint.

## Format

```json
{
  "id": "680677VR",
  "w": 28, "d": 47,
  "front": "bottom",
  "stories": 1,
  "src": "architecturaldesigns.com floor plan image, digitized 2026-12-10",
  "notes": "Split bedrooms; family room across the front.",
  "rooms": [
    {"n": "Family room", "x": 0, "y": 35, "w": 17, "d": 12},
    {"n": "Hall", "x": 13, "y": 5, "w": 4, "d": 30, "kind": "hall"},
    {"n": "Bedroom 1", "x": 17, "y": 3, "w": 11, "d": 14},
    {"n": "Kitchen", "x": 17, "y": 30, "w": 11, "d": 17, "cut": {"x": 25, "y": 44, "w": 3, "d": 3}},
    {"n": "Front porch", "x": 6.5, "y": 47, "w": 15, "d": 6, "kind": "porch"}
  ],
  "floors": [{"name": "Second floor", "rooms": []}]
}
```

- Units are feet. The origin is the top-left corner of the conditioned footprint. x runs right, y runs down the page, and the front of the house is at the bottom (y = d).
- `kind` is optional. Names usually tell the engine enough. Set `porch` for porches, decks, stoops and balconies, `hall`, `stairs`, `garage`, `storage`, or `open` for open-to-below areas.
- `cut` removes a rectangular notch from a room, for an L-shaped room or a corner bite.
- `floors` lists the upper floors. The main floor is `rooms`. For stacked flats set `"stacked": true`, so the floors read Lower unit and Upper unit.
- For duplexes, digitize unit A only and set `"mirror": "x"` for side-by-side units or `"mirror": "y"` for front-back units. Add `"shared"` (main floor) or `floors[i].shared` for rooms that are not mirrored, such as a common stair or breezeway. `units` is the unit count.

## Steps

1. Get the plan image or PDF page at the largest size available. Read the overall width and depth from the dimension strings.
2. Work row by row from the rear wall (y = 0) to the front. For each room, take the label size, set x and y from the rooms already placed, and snap to the nearest 0.5 ft.
3. Halls and closets usually carry no size label. Size them as the gap between labelled rooms.
4. Check that each row adds up to the overall width and each column to the overall depth. If a label disagrees with the overall dimension, trust the overall dimension and shrink the hall or closet.
5. Run `python3 -I skills/plan-layouts/validate.py` from the Planmill folder. It reports overlapping rooms, zero-size or very narrow rooms and how much of the footprint the rooms cover. Then render the layout in the app. Planmill fills enclosed slivers between rooms automatically. Real gaps on the outside show up as notches.
6. Put the file in `layouts/` and run `python3 build.py`, or paste the JSON into **Lot studio → Saved homes → Import a layout (JSON)**. An import is stored in the project and browser storage and does not need a rebuild.
7. Render the plan from the card and compare it with the source sheet: room names, sizes, the front door on the porch, bedrooms on outside walls. Fix the JSON and repeat.

## What the engine does with a layout

- **Walls:** exterior wherever a room meets the outside, interior between rooms, a heavy party wall between duplex units, and no wall between open rooms (living, family, great room, kitchen, dining, entry, foyer, loft). Open boundaries draw as a dashed line.
- **Doors** are placed by room type:
  - Bedrooms open to the hall, then an open room.
  - Closets open to their bedroom.
  - The walk-in and primary bath open to the primary bedroom. Other baths open to the hall.
  - The pantry opens to the kitchen.
  - Laundry opens to the hall or kitchen.
  - Every porch gets one door per unit. A garage gets an overhead door.
- **Windows:** one to three 3 ft windows on the outside walls of each habitable room and bath, kept clear of doors.
- **Edits:**
  - Rooms can be added, removed, renamed and resized by chat or by Claude's `edit_layout` tool. A closet, pantry, laundry or bath is carved from a host room. Larger rooms become a bump-out on the rear, front, left or right.
  - The plan can be mirrored, rotated and switched between floors.
  - With the Select tool, drag any wall. Outside walls move on every floor.
  - The footprint controls scale the whole layout in proportion.
  - **Save as my plan** stores the edited layout as a new saved home.
- **Lots:** any polygon lot. Setbacks apply line by line: front, rear, left and right are classified by which way each lot line faces. The buildable area is a 0.5 ft grid. *Best spot on lot* places the real footprint (L-shapes and notches included) as close to the front setback as it fits, centred side to side. The LOJIC parcel outline can be used directly. Porches inside a setback raise a caution, because LDC encroachment rules vary.

## Limits

- Room sizes come from published marketing drawings, so they are not framing dimensions.
- Doors and windows are placed by rule, not copied from the drawing. Check them against the source.
- Elevations, roof and section are schematic and drawn from the overall footprint.
- Code checks are IRC-based screening only: R304 habitable room 70 sf and 7 ft, R310 bedroom egress needs an outside wall, R311.6 halls 3 ft. Verify against the current Kentucky Residential Code and Louisville Metro.
