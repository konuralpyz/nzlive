---
name: nzlive
description: Use when building, adapting, packaging, validating, or debugging static interactive web mini-apps (.zip) for NotZ NZLive, or when an NZLive ZIP fails upload, CSP, storage, navigation, or mobile layout checks.
---

# NZLive — Interactive Mini-Apps for NotZ

## Overview

**NZLive** runs self-contained static web mini-apps inside NotZ note cards (iOS and Web) within a strict sandboxed viewer with persistent, per-user cloud-synced `localStorage` and local data `fetch()`.

**Core principle:** Ship a ready-to-run static `.zip` with `index.html` at its root, all images/data bundled locally, zero external API calls, classic scripts (no unbundled ES module relative imports), and mobile-first layout that clears the floating bottom dock.

## Quick Reference — Hard Limits

| Constraint | Exact Limit | Failure Code / Behavior |
|---|---|---|
| Upload format | `.zip` only (filename ≤ 110 chars + `.zip`) | `WEB_PAGE_INVALID` |
| Compressed `.zip` size | **≤ 2 MiB** (`2,097,152` bytes) | `WEB_PAGE_INVALID` |
| Expanded (uncompressed) total | **≤ 3 MiB** (`3,145,728` bytes) | `WEB_PAGE_ARCHIVE_LIMIT` |
| Total ZIP entries (all entries, incl. folders/`__MACOSX`) | **≤ 64 entries** | `WEB_PAGE_ARCHIVE_LIMIT` |
| Encoded storage payload (JSON + base64 binaries) | **≤ 3,840 KiB** (`3,932,160` bytes) | `WEB_PAGE_ARCHIVE_LIMIT` |
| Single-page rendered size / runtime JS media map | **≤ 4 MiB** / **≤ 6 MiB** combined | Blank preview + warning banner |
| Persistent `localStorage` / `sessionStorage` | **≤ 256 KiB** (`262,144` bytes) serialized JSON | Throws `QuotaExceededError` |
| Path length & characters | ≤ 256 chars; no `\ : % ? #` or control chars | `WEB_PAGE_INVALID` |

> Base64 adds ~33% overhead to images and fonts. Keep total uncompressed binary assets (`.webp`, `.jpg`, `.png`, `.woff2`) around **≤ 2.0 MiB** so the encoded bundle stays safely under 3,840 KiB.

## Allowed Files & External CDNs

- **Packaged files kept by NotZ:** `.html`, `.htm`, `.css`, `.js`, `.mjs`, `.json`, `.csv`, `.tsv`, `.txt`, `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.avif`, `.svg`, `.woff`, `.woff2`.
  - Any other extension (`.ico`, `.ttf`, `.otf`, `.mp3`, `.mp4`, `.pdf`, `.wasm`) is silently dropped—never reference them.
- **Forbidden source files (`WEB_PAGE_SOURCE`):** Never include `package.json`, `vite.config.*`, `.ts`, `.tsx`, or `.jsx` files/references. Always export built static output.
- **Allowed HTTPS CDNs (scripts, stylesheets, and fonts ONLY):**
  - `https://cdn.jsdelivr.net`
  - `https://unpkg.com`
  - `https://cdnjs.cloudflare.com`
  - `https://cdn.tailwindcss.com`
  - `https://fonts.googleapis.com`
  - `https://fonts.gstatic.com`
- **Strictly blocked:**
  - Plain `http://` URLs (even on allowed CDNs) → `WEB_PAGE_EXTERNAL`
  - External `<img src="https://...">` (even on allowed CDNs) → `WEB_PAGE_EXTERNAL` & CSP `img-src data:`
  - External `fetch()`, `XMLHttpRequest`, WebSockets, or form submissions → blocked by `connect-src 'none'` & `form-action 'none'`

## Runtime Capabilities & Gotchas

1. **Local Data via `fetch()`:** Packaged `.json`, `.csv`, `.tsv`, and `.txt` files work offline through NZLive's `fetch()` shim (`fetch('data/items.json')`). Do NOT use `fetch()` to load `.svg` or images—use `<img>`, CSS `url(...)`, or inline `<svg>`.
2. **Per-User Persistent `localStorage`:** Standard `localStorage` persists per user across sessions and syncs to the cloud when closing the viewer.
   - Store compact JSON strings only (never base64 images).
   - Wrap `localStorage.setItem()` in `try/catch` for `QuotaExceededError` (256 KiB cap).
   - `sessionStorage` persists across page transitions until the viewer closes.
3. **Classic Scripts Over ES Modules:** Local `<script src="app.js">` files are rewritten to `data:text/javascript` URIs. Relative ES module imports (`import x from './utils.js'`) fail inside `data:` scripts. Use classic `<script src="...">` files or a single bundled IIFE script.
4. **Multi-Page Navigation:** Relative `<a href="details.html">` and `<a href="details.html#section">` links work with NZLive's native Back button (64-step history). Same-page `#anchor` links work normally. External `<a href="https://...">` links have their `href` stripped.
5. **Images & Media:** Relative `<img src>`, CSS `url(...)`, inline `style="background:url(...)"`, and JS-assigned `img.src = 'img/a.webp'` are automatically resolved to packaged `data:` URIs. `srcset` is stripped—always provide a normal `src`.
6. **Stripped Elements:** `<base>`, `<meta http-equiv>`, `<iframe>`, `<object>`, and `<embed>` are removed before rendering. Form `submit` works in JS—always call `event.preventDefault()`.

## Mobile-First Layout & Viewer Chrome

- Always set `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- **Floating bottom glass dock:** NotZ overlays a bottom-center floating glass bar (`62px` tall expanded, shrinks to `42px` on touch).
  - Add `padding-bottom: calc(96px + env(safe-area-inset-bottom))` to `body` or main scroll containers.
  - Place any fixed bottom bar above the dock (e.g. `bottom: calc(76px + env(safe-area-inset-bottom))`) or use top/inline controls.
- **Top safe area:** The viewer runs fullscreen under the status bar. Pad sticky headers with `padding-top: max(14px, env(safe-area-inset-top))`.
- **240px card preview:** Before opening fullscreen, NotZ displays a non-interactive `240px`-tall top preview of `index.html`. Keep the hero/header crisp and meaningful within the top 240px.

## Build, Validate & Package Workflow

1. Create a clean project folder with `index.html` at its root (no `package.json`, no `.ts`/`.tsx`/`.jsx`, no hidden OS junk).
2. Compress photos to `.webp` or `.jpg` (e.g., 800–1200px max width) and prefer system fonts, Google Fonts, or subset `.woff2`.
3. Verify the folder and build a clean `.zip` using the bundled zero-dependency tool:
   ```bash
   node scripts/nzlive-tool.mjs pack ./my-nzlive-app ./my-nzlive-app.zip
   ```
   Or validate an existing folder or `.zip`:
   ```bash
   node scripts/nzlive-tool.mjs validate ./my-nzlive-app.zip
   ```
4. Fix every reported error and review every runtime warning before handing the `.zip` to the user.

## Starter Pattern (`index.html` + `app.js` + `data.json`)

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Daily Checklist</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="hero">
    <h1>Daily Checklist</h1>
    <p id="summary">Loading…</p>
  </header>
  <main id="list"></main>
  <script src="app.js"></script>
</body>
</html>
```

```javascript
// app.js — classic script (no relative ES module imports)
const STORAGE_KEY = 'checklist:v1';
let done = {};
try { done = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); } catch {}

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(done)); }
  catch (err) { console.warn('Storage full', err); }
}

fetch('data.json')
  .then((r) => r.json())
  .then((items) => {
    const list = document.getElementById('list');
    const render = () => {
      list.innerHTML = '';
      let count = 0;
      items.forEach((item) => {
        const checked = !!done[item.id];
        if (checked) count++;
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = checked;
        input.onchange = () => { done[item.id] = input.checked; save(); render(); };
        label.append(input, document.createTextNode(item.title));
        list.append(label);
      });
      document.getElementById('summary').textContent = `${count} / ${items.length} done`;
    };
    render();
  });
```

## Common Mistakes

| Mistake | Why It Breaks in NZLive | Fix |
|---|---|---|
| Zipping from macOS Finder with `__MACOSX/` or `.DS_Store` | Wastes the 64-entry limit and bloats archive | Pack with `scripts/nzlive-tool.mjs pack` or `zip -r -X` |
| Using Unsplash/CDN image URLs in `<img>` | Rejected at upload (`WEB_PAGE_EXTERNAL`) & blocked by `img-src data:` | Download, compress to `.webp`/`.jpg`, and bundle inside ZIP |
| Using `<script type="module">` with `import './x.js'` | Scripts become `data:` URIs where relative imports fail | Use classic `<script src="...">` or bundle into one JS file |
| Calling external REST APIs with `fetch()` | Blocked by `connect-src 'none'`; triggers warning banner | Bundle `.json`/`.csv` data inside the ZIP and persist user edits in `localStorage` |
| Shipping Vite/React source (`package.json`, `.tsx`) | Rejected at upload (`WEB_PAGE_SOURCE`) | Build static bundle first, strip `package.json`, ensure relative paths |
| Putting fixed CTA buttons at `bottom: 12px` | Collides with NotZ's floating glass dock | Offset above dock (`bottom: calc(76px + env(safe-area-inset-bottom))`) |

## Deep References

- [references/runtime-and-csp.md](references/runtime-and-csp.md) — Exact CSP policy, shims (`localStorage`, `fetch`, media rewriting), navigation rules, and error code table.
- [references/mobile-ux-checklist.md](references/mobile-ux-checklist.md) — Viewer chrome dimensions, 240px card preview tips, safe areas, and asset budgeting.
- [scripts/nzlive-tool.mjs](scripts/nzlive-tool.mjs) — Zero-dependency validator and clean ZIP packager.
