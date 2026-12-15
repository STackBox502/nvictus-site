# NVICTUS design + verification tools

Everything is project-scoped: it lives in this repo and runs only when you open or run this project. Nothing is installed globally.

## One-time setup (your machine)

These commands download packages, so run them only when you choose to:

```bash
cd tools && npm install && npm run browser:install
```

Optional, for background removal (Python):

```bash
python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt
```

## Prove everything works

Terminal 1 starts the local demo, which uses sample data only:

```bash
cd tools && npm run demo
```

Terminal 2 runs every tool against that demo:

```bash
cd tools && npm run check
```

You should see `7/7 passed`. Screenshots, the test inbox record, axe results and UI UX Pro Max output are saved to `tools/evidence/`.

## What's here

| Tool | Where | How you use it |
|---|---|---|
| frontend-design | `.claude/skills/frontend-design` | In Claude Code, in this repo: "use frontend-design to…" |
| UI UX Pro Max | `.claude/skills/ui-ux-pro-max` | "use ui-ux-pro-max to review the form", or run `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "form errors" --domain ux` |
| Impeccable | `.claude/skills/impeccable` | "use impeccable to critique index.html". Its scripts download Impeccable's own engine on first use. |
| Vercel web-design-guidelines | `.claude/skills/web-design-guidelines` | "review index.html with web-design-guidelines" |
| Agent Browser | `.claude/skills/agent-browser` + `tools/` (CLI) | `npx agent-browser open http://localhost:8787` then `npx agent-browser snapshot -i` |
| Stitch skills (4) | `.claude/skills/stitch-*` + `.mcp.json` | Needs `STITCH_API_KEY` (see below) |
| Figma MCP | `.mcp.json` | Sign in to Figma when Claude Code asks |
| 21st MCP | `.mcp.json` | Sign in to 21st.dev when Claude Code asks |
| Playwright | `tools/` | Powers `npm run check` and the agent tests (`npm run test:form`, `test:errors`, `test:promises`) |
| axe-core | `tools/` | Accessibility scan inside `npm run check` |
| Leonardo | `tools/` | Contrast math, e.g. it shows the grey `#6B6B6B` text fails WCAG AA |
| Lucide | `tools/node_modules/lucide-static/icons/*.svg` | Copy an SVG icon straight into the page |
| rembg | `tools/requirements.txt` | `.venv/bin/rembg i input.webp output.png` |

**Not installed on purpose.** shadcn/ui, Magic UI, Motion, Astryx and Excalidraw are React libraries, and this site is one HTML file, so they need a React project before they're useful. Add them there with their own CLI, for example `npx shadcn@latest init`. Excalidraw also works in the browser at excalidraw.com. Screenshot to Code is a separate app that needs Docker and an AI API key. Awesome DESIGN.md is a library of reference files: copy one in when you want a style to start from.

## Keys and sign-ins (never paste keys into chat or commit them)

- **Stitch:** stitch.withgoogle.com → Settings → API Keys. Then `export STITCH_API_KEY=...` in your shell before starting Claude Code. `.mcp.json` reads the key from that variable, so it never lives in git.
- **Figma / 21st:** Claude Code opens a sign-in page the first time you use the tool.
- **Approve project servers:** the first time you open the repo, Claude Code asks you to allow the servers in `.mcp.json`.

## Sources (pinned commits, copied 2026-12-15)

- anthropics/skills `c82f95b`
- nextlevelbuilder/ui-ux-pro-max-skill `425e9b0` (MIT)
- pbakaus/impeccable `9e3373e` (Apache-2.0)
- vercel-labs/agent-skills `18e8440`
- vercel-labs/agent-browser `d0f0613` (Apache-2.0)
- google-labs-code/stitch-skills `c2faa51` (Apache-2.0)

Each skill folder keeps its upstream LICENSE file. To update a skill, re-copy it from upstream.
