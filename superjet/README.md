# Superjet concept: procedural Blender pipeline

One script models, shades, lights and renders a 10-passenger super-midsize
business jet concept in Blender 4.2+ (tested on **4.2 LTS** and **4.5 LTS**).
All four presentation views come from the same model, so every detail matches
across angles.

## Run it

```bash
blender --background --python generate_superjet.py
```

Output: `./superjet_concept.blend` (saved before rendering) and `./renders/*.png`
(1920×1080, 16-bit PNG, Cycles 256 spp, OpenImageDenoise, AgX Punchy).

| Pass | Command | Use |
|---|---|---|
| 1. Geometry check | `blender -b --python generate_superjet.py -- --preview` | 1280×720, 32 spp, about 1 min per view on CPU |
| 2. Presentation | `blender -b --python generate_superjet.py` | 1920×1080, 256 spp (the spec) |
| 3. Pitch-deck final | `blender -b --python generate_superjet.py -- --final` | 3840×2160, 512 spp. Use a GPU. |

Other flags: `--cameras 1,4`, `--samples N`, `--res 2560x1440`, `--outdir PATH`,
`--no-render`, `--cpu`. GPU is picked automatically (OptiX → CUDA → HIP → Metal → oneAPI → CPU).

## Verified dimensions (evaluated mesh, after subdivision)

| | Spec | Model |
|---|---|---|
| Length | 22.5 m | 22.47 m |
| Wingspan | 21.0 m | 21.02 m (winglet tips) |
| Height | 6.4 m | 6.42 m (top of T-tail bullet) |
| Fuselage diameter | 2.6 m | 2.60 m |

## What's in the model

- **Fuselage.** A loft of 64-vertex rings driven by PCHIP top, bottom and half-width
  profiles. It has an ogive nose with droop, a 30° windshield step, a constant
  2.6 m cabin, and an upswept tail cone ending in a hollow titanium APU exhaust.
  The dorsal spine is a ridge built into the skin, so it flows into the fin.
- **Glazing.** 7 oval windows per side, conformed to the skin. Each has a dark
  backing, domed smoked glass and a raised chrome bezel. The wrap-around
  windshield has 6 panes on black frame posts.
- **Wing.** 28.1° quarter-chord sweep, supercritical-style aft-cambered airfoil,
  a straight-trailing-edge inboard section (Yehudi), 3° dihedral, and blended
  winglets lofted on a curved path (75° cant). It also has a belly and
  wing-root fairing and 3 flap-track fairings per side.
- **T-tail.** 40° swept fin, 30° swept stabiliser with 2° anhedral, and a
  bullet fairing at the junction.
- **Engines.** Revolved nacelles with a chrome intake lip and hollow duct,
  24-blade twisted fan, spinner, core nozzle and exhaust plug, on airfoil pylons.
- **Landing gear.** Tricycle gear with twin wheels on every leg. Each leg has
  an oleo strut, chrome piston, torque links and axle, plus tyres with tread
  grooves, machined hubs, a main-gear drag brace, and strut and nose-well doors.
- **Details.** Red and green nav lights, top and belly beacons, a tail strobe,
  blade antennas, pitot probes, the radome seam, an entry-door outline (left)
  and an overwing-exit outline (right).

## Livery and how to tweak it

The fuselage, belly fairing and dorsal spine share one material,
`Livery_Crimson_Black`. It is metallic crimson (with a flake normal under a
clear coat) over satin stealth black, split by a 28 mm brushed-chrome pinstripe.

To reshape the swoop, open the material in the Shader Editor and edit the
**"Livery Split"** Float Curve. X is fuselage station (nose to tail) and Y is
split height. Wing and stabiliser tops, the fin and the winglets are crimson.
Undersides and nacelles are black. Leading edges are brushed titanium.

## Studio

The studio is a 360° cyclorama bowl, so the backdrop never runs out at any
camera angle. The floor is polished concrete, and the matte wall has a subtle
light wash.

Lighting is a 3-point softbox rig:

- a 26 m overhead strip light down the spine
- a warm key at 45° front-left
- a cool rim light from rear-right

All lights are hidden from the camera but show in reflections.

## Pitch-deck reality check (verified Dec 2026)

This airframe is a **Challenger 3500-class** jet. The Challenger 3500 is
20.9 m long, has a 21.0 m span and is about 6.1 m tall. It flies **3,400 nm**,
with a typical cruise of M0.80 and a top speed of M0.83
([Bombardier factsheet](https://bombardier.com/sites/default/files/2024-04/Challenger3500-factsheet.pdf)).
The G280 flies 3,600 nm
([AOPA](https://www.aopa.org/go-fly/aircraft-and-ownership/aircraft-guide/aircraft/gulfstream-g280)).

A **5,000–6,000 nm at Mach 0.90** envelope belongs to a G500-class jet: 27.8 m
long with a 26.3 m span. Even that jet flies only 5,000 nm at M0.85, and
**3,800 nm at M0.90**
([Gulfstream](https://www.gulfstream.com/en/aircraft/gulfstream-g500/)).
New York to Tokyo is about 5,850 nm.

For the deck, either quote about **3,600–4,000 nm at M0.85 max** as a *concept
target*, or scale the airframe to about 27–28 m.
