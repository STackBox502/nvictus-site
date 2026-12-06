# Envision General Contractors — scroll-build site

Static, single-page marketing site whose job is **phone calls and quote requests**. The hero is a scroll effect: a house goes from empty lot to finished home across 5 stages as the visitor scrolls.

Plain HTML/CSS/vanilla JS. No framework, no build step, no animation library (the scroll engine is ~150 lines of `requestAnimationFrame` code in `main.js`).

> The repo root `index.html` + `/assets` is the separate NVICTUS landing page and is untouched. **Everything for this site lives in `/public`.**

```
public/
  index.html          page (all real content is plain HTML for SEO)
  styles.css          styles; brand colors are CSS custom properties at the top
  main.js             tracking + scroll-build engine
  _headers            Cloudflare Pages cache/security headers
  favicon-32.png, apple-touch-icon.png, icon-512.png
  assets/
    logo.png|webp     full logo lockup (transparent), from the client-supplied logo
    brand/            mark-only + white versions
    og-image.jpg      1200x630 social share image (logo, not AI art)
    fonts/            Montserrat variable woff2 (SIL OFL), self-hosted
    stages/           stage-1..5.webp + stage-1..5-portrait.webp  (PLACEHOLDERS now)
tools/
  make-placeholder-stages.py   regenerates the labeled placeholder stage images
```

## Run locally

Any static server pointed at `public/`. For example:

```bash
npx http-server public -p 8788 -c-1
```

Then open http://localhost:8788. (Opening `index.html` as a file won't work, because asset paths are root-relative.)

## Deploy to Cloudflare Pages

- **Output directory: `public`**
- Build command: *(none)*
- Framework preset: *None*

Dashboard: Workers & Pages → Create → Pages → Connect to Git → pick this repo/branch → set the build output directory to `public` → Deploy.
Or with Wrangler from the repo root:

```bash
npx wrangler pages deploy public --project-name envision-gc
```

Canonical/OG/JSON-LD URLs assume `https://www.envisiongc.com/`. If the site goes live on a different domain, update those in `<head>`.

## How the scroll build works

- `.build__track` is ~4 screens tall (`420vh` desktop, `360vh` mobile). Inside it, `.build__stage` is `position: sticky` and fills the viewport.
- Scroll progress (0 to 1) maps to stage space (0 to 4). Each layer crossfades in and drifts slightly for parallax. Only `opacity` and `transform` change.
- Layout is measured only on load/resize. The scroll listener is passive and schedules one `requestAnimationFrame`, so no per-scroll layout work happens.
- Stage 1 is preloaded (LCP). Stages 2–5 load once the page is idle, or just in time if the visitor scrolls fast.
- Each layer has a CSS gradient behind it, so a missing image degrades to a gradient instead of a broken image.
- **`prefers-reduced-motion: reduce`**: no tall track and no animation. Stage 5 (finished home) shows as a normal one-screen hero.
- Call and quote buttons are always reachable: header buttons, hero buttons, a sticky mobile bar (under 768px), and a "Skip animation" link.
- The caption **"Illustrative build animation (AI-generated)"** is always on screen while the stage is visible. Stage images are never used in the project gallery.

## Tracking (dataLayer)

No analytics or tag-manager IDs are installed. Events pushed to `window.dataLayer`:

| event | when | params |
|---|---|---|
| `call_click` | any `tel:` CTA clicked | `cta_location`, `link_url` |
| `quote_click` | any quote/email CTA clicked | `cta_location`, `link_url` |
| `form_view` | lead-form slot ≥40% visible (once) | — |
| `form_submit` | **hook**: call `window.envisionFormSubmitted()` | anything you pass |

Embedded third-party forms are cross-origin, so the page can't see a submit directly. Wire `form_submit` in one of three ways (all documented in `main.js` under "FORM SUBMIT HOOK"): the provider's on-submit callback, its `postMessage` events (set `FORM_ORIGIN`), or a thank-you-page redirect. The hook de-dupes repeat calls.

To add GTM/GA later, paste the snippet in `<head>` where `[GTM_CONTAINER_ID]` is noted.

## Placeholders still to fill

Each one renders as a yellow, dashed `[LIKE_THIS]` tag so none can ship unnoticed. To find them all: `grep -n "\[[A-Z]" public/index.html public/main.js public/styles.css`

| Placeholder | Where | Notes |
|---|---|---|
| `[PHONE]` (13×) | header, hero, area, contact, form fallback, footer, mobile bar, JSON-LD | Use the same format everywhere; `tel:` links need digits, e.g. `tel:+15025551234` |
| `[EMAIL]` (6×) | contact, form fallback, footer, JSON-LD | |
| `[STREET_ADDRESS]`, `[ZIP]` | contact, JSON-LD | Omit the street address if they don't want it public; keep the city |
| `[HOURS]`, `[HOURS_SCHEMA …]` | contact, JSON-LD | Schema format: `Mo-Fr 08:00-17:00` |
| `[YEARS]` | footer | Only a verified number; otherwise delete the line |
| `[LICENSE_TEXT]` | footer | Exact wording from license/insurance docs, or delete the paragraph |
| `[LEAD_FORM_EMBED]` | contact | Paste the iframe/script inside `#lead-form` |
| `[FORM_PROVIDER_ORIGIN]` | `main.js` | Only needed for the postMessage route |
| `[PROJECT_PHOTO_1…6]`, `[PROJECT_1…6_CAPTION]` | gallery | **Real photos only.** Caption = project type + city |
| `[REVIEWS]`, `[GOOGLE_REVIEWS_URL]` | reviews | Real reviews with source + permission only |
| `[ADDITIONAL_COUNTIES_OR_RADIUS]` | service area | Delete if Frankfort/Louisville/Lexington/Central KY is the full list |
| `[HEX_1]`, `[HEX_2]` | `styles.css` `:root` | Currently charcoal `#1e1e1f` (logo) and stone `#9a8a78` (current site theme). Swap for official brand colors if they exist |
| `[GTM_CONTAINER_ID]` | `<head>` comment | Only if/when they use a tag manager |

**Filled from the live site (envisiongc.com, Dec 2026). Confirm with the client:** business name; Frankfort, KY base; service area (Louisville, Frankfort, Lexington, Central Kentucky); the services list (residential new builds, commercial construction, renovations, construction management/consultation); the pre-/during-/post-construction process steps. Canonical domain is assumed to be www.envisiongc.com. The live site's social icons point to Wix's default accounts, so none are linked here.

## Stage image spec (what to generate)

Ten images: 5 stages × 2 crops. Same house, same lot, **same locked camera** across all five stages of each crop. Drop them into `public/assets/stages/` with these exact names. No code changes needed.

| File | Stage | Shows |
|---|---|---|
| `stage-1.webp` / `stage-1-portrait.webp` | 1 · Empty lot | Graded, cleared lot; survey stakes + string line marking the footprint |
| `stage-2.webp` / `stage-2-portrait.webp` | 2 · Foundation | Poured foundation/slab in the staked footprint; nothing above it |
| `stage-3.webp` / `stage-3-portrait.webp` | 3 · Framing | Wall studs, top plates and roof trusses on the foundation; open sky through the frame |
| `stage-4.webp` / `stage-4-portrait.webp` | 4 · Roof & siding | Roof shingled, siding on, windows installed, no landscaping, some site debris OK |
| `stage-5.webp` / `stage-5-portrait.webp` | 5 · Finished | Same house complete: driveway, walkway, sod, shrubs, warm interior lights at dusk |

**Dimensions**

| Crop | Size | Aspect | Used when | Target file size |
|---|---|---|---|---|
| Landscape | **1920 × 1080** | 16:9 | screen wider than 3:4 | ≤ 180 KB each |
| Portrait | **1080 × 1920** | 9:16 | phones / tall screens | ≤ 150 KB each |

Export **WebP, quality ~72–78**. Keep sizes in budget: stage 1 is the LCP image, and a 600 KB stage 1 will push mobile LCP past 2.5 s.

**Composition (so the overlay text doesn't cover the house)**

- *Landscape:* house centered horizontally at about **55–62% from the left**, since headline text sits in the left ~40%, which is darkened. Ground line at about 60–65% of the height. Leave the bottom 10% quiet (caption and skip link sit there).
- *Portrait:* house in the **lower 55%** of the frame; the top 45% is mostly sky, because the headline sits there. Leave the bottom 8% quiet.
- One camera for every stage: **front three-quarter view, eye level (~5 ft), 35mm-equivalent, ~60–80 ft back**, dusk/golden-hour light from camera-left, same sky, same trees, same neighboring context. Only the structure changes.

**Recommended method (keeps the camera identical):** generate **stage 5 first**, then derive stages 4 → 1 from it with an image-*edit* pass on that exact frame ("remove landscaping and driveway, leave siding and roof," and so on). Generating five images independently almost never matches camera position, lens and light, and any drift shows as a jump during the crossfade. Do the landscape set, then outpaint/reframe stage 5 to 9:16 and repeat the edit chain for the portrait set.

**Prompt skeleton (Subject / Environment / Camera / Sequence):**

- **Subject:** a single-story [or two-story] Kentucky ranch-style family home, [siding color], dark architectural shingle roof, [porch/garage details]. It must not depict a real Envision project.
- **Environment:** suburban Central Kentucky lot, mature tree line behind, open lawn, overcast-to-dusk sky, no people, no vehicles, no signage or logos.
- **Camera:** front three-quarter, eye level, 35mm, static tripod, deep focus, photoreal.
- **Sequence:** stage 5 is the base frame; each earlier stage is an edit of the same frame that removes one construction layer.

After replacing the files, re-run Lighthouse mobile and confirm LCP < 2.5 s.

## QA checklist used

- 390 × 844 and 1440 × 900: all 5 stages reached in order, no horizontal overflow, no console errors, no failed requests.
- Reduced motion: one-screen hero, stage 5 shown, no animation.
- Keyboard: skip link → logo → nav → CTAs → skip-animation, all with a visible 3px focus ring.
- dataLayer: nothing fires on load; `call_click`/`quote_click` carry `cta_location`; `form_view` fires once; `form_submit` de-dupes.

## Licenses

Montserrat © The Montserrat Project Authors, SIL Open Font License 1.1.
