# Third-party Claude skills

Vendored copies of public GitHub skills, installed 2026-11-28. Each folder keeps its upstream LICENSE.
To update one, re-clone the upstream repo and copy the same folder over it.

| Skill folder | Upstream | Commit | License |
|---|---|---|---|
| humanizer | https://github.com/blader/humanizer | a32f244 | MIT |
| scroll-craft | https://github.com/nateherkai/scroll-craft (plugins/nateherk-design/skills/scroll-craft) | 75d81f7 | MIT |
| hyperframes, hyperframes-cli, hyperframes-registry, media-use, reverse-any-video, style-sampling | https://github.com/heygen-com/hyperframes (skills/) | 7ee29db | Apache-2.0 |
| playwright-cli | https://github.com/microsoft/playwright-cli (skills/playwright-cli) | dc5f4d5 | Apache-2.0 |

## Notes

- **Hyperframes** renders through `npx hyperframes`, which downloads the CLI when it is first used. Usage telemetry is
  switched off for this project in `.claude/settings.json` (`HYPERFRAMES_NO_TELEMETRY=1`). HeyGen sign-in
  (`npx hyperframes auth login`) is optional: it adds the music catalog and voiceover; local tools work without it.
- **scroll-craft** only calls an external API (kie.ai) if you want it to generate imagery. That needs
  `KIE_AI_API_KEY` in a `.env` file (gitignored) and costs credits. Bring-your-own-assets builds need no key.
- **humanizer** is mostly writing guidance. It ships one 154-line Python file (`scripts/validate-package.py`) that only reads local files (imports json, re, pathlib; no network or subprocess calls). Nothing runs it automatically.
- **playwright-cli** needs the CLI itself (`npm install -g @playwright/cli@latest`) and a Chromium browser. The skill only teaches usage.
- **Hyperframes usage notes:** besides the CLI telemetry switch, the skill text tells the agent to run `npx hyperframes events` unless the person says no. This project declines it (see `CLAUDE.md`).
- **Hyperframes cost wording:** the media-use skill says not to volunteer prices or credit estimates. This project overrides that for the owner (see `CLAUDE.md`).
