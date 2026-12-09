# NZLive Skill for NotZ

An Agent Skill that teaches AI coding assistants how to build, validate, package, and debug interactive static web mini-apps (`.zip`) for **NotZ NZLive**.

## Install

Install with the [Skills CLI](https://skills.sh):

```bash
npx skills add konuralpyz/nzlive-skill
```

Or clone and copy `skills/nzlive` into your agent's skills directory (e.g. `~/.claude/skills/nzlive` or `~/.agents/skills/nzlive`).

## What's Included

- **[skills/nzlive/SKILL.md](./skills/nzlive/SKILL.md)** — Core NZLive limits, allowed file types and CDNs, runtime shims (`localStorage`, `sessionStorage`, local `fetch()`), classic script rules, mobile safe-area layout, and common mistakes.
- **[skills/nzlive/references/runtime-and-csp.md](./skills/nzlive/references/runtime-and-csp.md)** — Exact Content Security Policy, sandbox behavior, media rewriting, multi-page navigation stack, and import error codes.
- **[skills/nzlive/references/mobile-ux-checklist.md](./skills/nzlive/references/mobile-ux-checklist.md)** — Fullscreen edge-to-edge layout, floating bottom glass dock clearance, 240px card preview tips, and asset budgeting.
- **[skills/nzlive/scripts/nzlive-tool.mjs](./skills/nzlive/scripts/nzlive-tool.mjs)** — Zero-dependency Node.js (>= 18) validator and clean `.zip` packager that mirrors NotZ's import checks.

## Validator & Packager CLI

Validate a project folder or an existing `.zip` before uploading to NotZ:

```bash
node skills/nzlive/scripts/nzlive-tool.mjs validate ./my-mini-app
node skills/nzlive/scripts/nzlive-tool.mjs validate ./my-mini-app.zip
```

Package a clean `.zip` (automatically skipping `.DS_Store`, `__MACOSX`, `.git`, and `node_modules`) and validate it in one step:

```bash
node skills/nzlive/scripts/nzlive-tool.mjs pack ./my-mini-app ./my-mini-app.zip
```

## Key NZLive Constraints at a Glance

- **Format:** `.zip` with `index.html` at the root
- **Size limits:** ≤ 2 MiB compressed ZIP · ≤ 3 MiB expanded · ≤ 64 ZIP entries · ≤ 3,840 KiB encoded storage
- **Allowed CDNs (HTTPS only, scripts/styles/fonts):** `cdn.jsdelivr.net`, `unpkg.com`, `cdnjs.cloudflare.com`, `cdn.tailwindcss.com`, `fonts.googleapis.com`, `fonts.gstatic.com`
- **Images:** Must be bundled inside the ZIP (no external image URLs)
- **Offline data & state:** Read bundled `.json`/`.csv`/`.tsv`/`.txt` files with `fetch()`, persist per-user state in `localStorage` (up to 256 KiB serialized JSON)

## License

[MIT](./LICENSE)
