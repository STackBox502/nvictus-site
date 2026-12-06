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

**Installed:** the client-supplied renders (Envision build images handoff, Dec 2026).

| Stage | Desktop / tablet (1920×1080) | Phones <768px (1280×720) |
|---|---|---|
| 1 · Empty lot | `stage-1.webp` (174 KB) | `stage-1-m.webp` (79 KB) |
| 2 · Foundation | `stage-2.webp` (199 KB) | `stage-2-m.webp` (84 KB) |
| 3 · Exposed framing | `stage-3.webp` (233 KB) | `stage-3-m.webp` (99 KB) |
| 4 · Roof & exterior | `stage-4.webp` (205 KB) | `stage-4-m.webp` (86 KB) |
| 5 · Finished home | `stage-5.webp` (230 KB) | `stage-5-m.webp` (95 KB) |

The 1920px files are exactly as delivered. The `-m` files are derived from them (Lanczos resize, WebP q70) because the full-size stage 1 pushed mobile LCP to 2.6–3.6 s. The phone image area renders at about 850 CSS px wide, so 1280px stays sharp there.

**To replace the renders later:** overwrite `stage-N.webp` in `public/assets/stages/`, then regenerate the phone versions:

```bash
python3 -c "from PIL import Image
for i in range(1,6): Image.open(f'public/assets/stages/stage-{i}.webp').convert('RGB').resize((1280,720),Image.LANCZOS).save(f'public/assets/stages/stage-{i}-m.webp','WEBP',quality=70,method=6)"
```

Keep the house right of center (about 40–80% from the left). Desktop headline text covers the left side, and the phone crop is right-biased (`--stage-crop-x: 72%`).

These are **AI-generated illustrations, not Envision project photos.** The caption "Illustrative build animation (AI-generated)" is always shown, and they must never go in the project gallery. Small generative differences remain between stages; the crossfade softens them.

`tools/make-placeholder-stages.py` regenerates labeled placeholder art if it's ever needed for testing.

## QA checklist used

- 390 × 844, 820 × 1180 (portrait tablet) and 1440 × 900: all 5 stages reached in order, no horizontal overflow, no console errors, no failed requests.
- Loading: only stage 1 + stage 2 (idle) before the first scroll; stages 3–5 load during scroll. Phones fetch the `-m` variants, tablets and desktop the 1920px files.
- Lighthouse mobile with the real renders (5 runs, local server, simulated throttling): Performance 98–99, Accessibility/Best Practices/SEO 100, LCP 2.1–2.4 s, CLS 0, page weight 259 KB.
- Reduced motion: one-screen hero, stage 5 shown, no animation.
- Keyboard: skip link → logo → nav → CTAs → skip-animation, all with a visible 3px focus ring.
- dataLayer: nothing fires on load; `call_click`/`quote_click` carry `cta_location`; `form_view` fires once; `form_submit` de-dupes.

## Licenses

Montserrat © The Montserrat Project Authors, SIL Open Font License 1.1.
