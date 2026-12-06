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
    stages/           stage-1..5.webp, 1920x1080  (PLACEHOLDERS until the real renders are copied in)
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
- Stage 1 is preloaded (LCP). Stage 2 is fetched when the browser goes idle after load. Stages 3–5 load **on demand**, two stages ahead of the visitor's scroll position, so nothing beyond stage 2 is downloaded until someone actually scrolls.
- **Phones and portrait tablets:** the copy sits on top and the image sits below it, with a **right-biased crop** (`object-position: 72% 60%`) that keeps the house in view. Adjust `--stage-crop-x` in `styles.css` if a render's house drifts out of frame.
- Each layer has a CSS gradient behind it, so a missing image degrades to a gradient instead of a broken image.
- **`prefers-reduced-motion: reduce`**: no tall track and no animation. Stage 5 (finished home) is preloaded and shows as a normal one-screen hero.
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

## Stage images

**Five files, one crop, 16:9:**

| File | Stage | Size |
|---|---|---|
| `public/assets/stages/stage-1.webp` | Empty lot | 1920 × 1080 |
| `public/assets/stages/stage-2.webp` | Foundation | 1920 × 1080 |
| `public/assets/stages/stage-3.webp` | Exposed framing | 1920 × 1080 |
| `public/assets/stages/stage-4.webp` | Roof & exterior | 1920 × 1080 |
| `public/assets/stages/stage-5.webp` | Finished home | 1920 × 1080 |

**To install the real renders:** copy the five files over the placeholders in `public/assets/stages/` (same names), commit and push. No code changes are needed. (The handoff says "copy `assets/stages/` into the repository root"; for this repo that means `public/assets/stages/`, because `public/` is the site root.)

Budget: keep each file **≤ 180 KB** (WebP quality ~72–78). Stage 1 is the LCP element, and an oversized stage 1 is the fastest way to push mobile LCP past 2.5 s. Re-run Lighthouse mobile after swapping them in.

Composition that works with this layout: the house sits right of center (about 55–65% from the left), because desktop headline text covers the left ~40% and the mobile crop is right-biased.

These are **AI-generated illustrations, not Envision project photos.** The caption "Illustrative build animation (AI-generated)" is always shown, and they must never go in the project gallery. Small generative differences remain between stages; the crossfade softens them, but they are visible on close inspection.

`tools/make-placeholder-stages.py` regenerates the labeled placeholders if you ever need them again.

## QA checklist used

- 390 × 844, 820 × 1180 (portrait tablet) and 1440 × 900: all 5 stages reached in order, no horizontal overflow, no console errors, no failed requests.
- Loading: only stage 1 + stage 2 (idle) before the first scroll; stages 3–5 load during scroll.
- Reduced motion: one-screen hero, stage 5 shown, no animation.
- Keyboard: skip link → logo → nav → CTAs → skip-animation, all with a visible 3px focus ring.
- dataLayer: nothing fires on load; `call_click`/`quote_click` carry `cta_location`; `form_view` fires once; `form_submit` de-dupes.

## Licenses

Montserrat © The Montserrat Project Authors, SIL Open Font License 1.1.
