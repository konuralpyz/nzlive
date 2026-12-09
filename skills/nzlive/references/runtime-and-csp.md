# NZLive Runtime, CSP, Shims & Error Reference

This reference documents the exact validation rules, Content Security Policy (CSP), runtime shims, and error codes enforced by NotZ's NZLive viewer.

## 1. Content Security Policy (CSP) & Sandbox

Every NZLive package runs inside a double-isolated document (`sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer"`) with this CSP:

```http
default-src 'none';
script-src 'unsafe-inline' data: https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://cdn.tailwindcss.com https://fonts.googleapis.com https://fonts.gstatic.com;
style-src 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://cdn.tailwindcss.com https://fonts.googleapis.com https://fonts.gstatic.com;
img-src data:;
font-src data: https://cdn.jsdelivr.net https://unpkg.com https://cdnjs.cloudflare.com https://cdn.tailwindcss.com https://fonts.googleapis.com https://fonts.gstatic.com;
frame-src about:;
base-uri 'none';
form-action 'none';
connect-src 'none'
```

### Practical Consequences
- **No external network connections:** `connect-src 'none'` blocks `fetch()`, `XMLHttpRequest`, `WebSocket`, `EventSource`, and `navigator.sendBeacon()` to external origins.
- **No external images:** `img-src data:` blocks all `http://` and `https://` image URLs, even from allowed CDNs. Always bundle images inside the ZIP or inline `<svg>`.
- **No child frames or plugins:** `<base>`, `<meta http-equiv>`, `<iframe>`, `<object>`, and `<embed>` are stripped from HTML before rendering.
- **No popups or browser permissions:** `window.open`, geolocation, camera/mic, cookies, and native `IndexedDB` are disabled (incognito WebView on native).
- **CSP violation warning:** Any `securitypolicyviolation` triggers an in-viewer warning banner telling the user that some content could not load. Always verify zero CSP violations.
- **Forms:** `allow-forms` permits JS `submit` handlers, while `form-action 'none'` prevents outbound form submission. Always call `event.preventDefault()` on form submit.

## 2. Runtime Shims Provided by NZLive

Before any page script executes, NZLive injects an initialization shim into `<head>`:

### `localStorage` & `sessionStorage`
- Both `window.localStorage` and `window.sessionStorage` are replaced with Proxy-backed shims supporting `getItem`, `setItem`, `removeItem`, `clear`, `key`, `length`, property access, `Object.keys`, and `in`.
- All keys and values are coerced to strings (`String(k)`, `String(v)`).
- **Per-user cloud persistence (`localStorage`):**
  - Every user who opens a shared NZLive page gets their own isolated `localStorage` copy.
  - Changes save locally on-device immediately (offline-ready) and sync to the cloud when closing the viewer or hiding the browser tab.
- **Quota:** The UTF-8 byte length of `JSON.stringify(store)` must not exceed **256 KiB (`262,144` bytes)**. Exceeding this rolls back the write and throws `DOMException('NZLive storage is full', 'QuotaExceededError')`.
- **`sessionStorage`:** Persists across internal multi-page navigation during a single viewer session, cleared when the viewer closes. Also capped at 256 KiB.

### Local `fetch()` for Bundled Data Files
- `window.fetch()` intercepts relative (and root-relative `/...`) URLs that match packaged `.json`, `.csv`, `.tsv`, or `.txt` files:
  - `.json` → `application/json; charset=utf-8`
  - `.csv` → `text/csv; charset=utf-8`
  - `.tsv` → `text/tab-separated-values; charset=utf-8`
  - `.txt` → `text/plain; charset=utf-8`
- Missing local files resolve with HTTP `404` and empty body.
- Binary files (images, fonts) and `.html`/`.js`/`.css` files are **not** exposed through the `fetch()` data map.

### Static & Dynamic Media Rewriting
- At page render time, NZLive rewrites:
  - `<link rel="stylesheet" href="...">` → inlined `<style>` (with CSS `url(...)` rewritten to `data:` URIs)
  - `<script src="...">` → `data:text/javascript;charset=utf-8,...` (with `integrity` and `crossorigin` removed)
  - `<img src="...">` and `<source src="...">` → packaged `data:` URIs
  - `<style>` blocks and inline `style="..."` `url(...)` references → packaged `data:` URIs
  - `[srcset]` attributes → **removed** (always provide `src`)
- At runtime, a `MutationObserver` plus setter hooks on `HTMLImageElement.prototype.src`, `HTMLSourceElement.prototype.src`, `HTMLVideoElement.prototype.poster`, and `Element.prototype.setAttribute` automatically rewrite relative paths (e.g., `img.src = 'img/photo.webp'`, `innerHTML`, `style="background:url(...)"`) to packaged `data:` URIs—as long as the rendered page + media map stays within the **6 MiB** `MEDIA_ROOM` budget.

### Multi-Page Navigation
- Relative `<a href="page2.html">`, `<a href="sub/page.html#top">`, and directory links (`sub/` → `sub/index.html`) are intercepted and rendered inside the viewer with a 64-entry history stack.
- Same-page hash links (`<a href="#section">`) jump smoothly without reloading.
- External `<a href="https://...">` links have their `href` removed.
- The NotZ viewer's native **Back** button walks the internal history stack first and exits NZLive once back at the entry page.

## 3. Packaging & Encoding Details

During import, NotZ unzips the archive and encodes it into a UTF-8 JSON envelope (`NotZ-WebProject/1\n{...}`):
- Text files (`.html`, `.htm`, `.css`, `.js`, `.mjs`, `.json`, `.csv`, `.tsv`, `.txt`) are stored as UTF-8 strings.
- Binary/media files (`.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.avif`, `.svg`, `.woff`, `.woff2`) are stored as `data:<mime>;base64,...` strings.
- Total encoded payload must be **≤ 3,840 KiB (`3,932,160` bytes)**.
- Because JSON escaping + base64 encoding expand assets (~33% for binaries), a 2 MiB ZIP full of already-compressed JPEGs/WebPs can still exceed the 3,840 KiB encoded storage cap if the binaries exceed ~2.7 MiB uncompressed (and even earlier when combined with HTML/JS/CSS or render-time duplication).

## 4. Import & Runtime Error Codes

| Error Code | Exact Trigger | How to Fix |
|---|---|---|
| `WEB_PAGE_INVALID` | Not a `.zip` file, empty file, ZIP > 2 MiB, duplicate path, path > 256 chars, forbidden path chars (`\ : % ? #` or control chars), or forbidden path segment (`.`, `..`, `__proto__`, `constructor`, `prototype`) | Package a clean `.zip` ≤ 2 MiB with simple lowercase ASCII relative paths (`assets/hero.webp`) |
| `WEB_PAGE_ARCHIVE_LIMIT` | > 64 entries in the ZIP (counted *before* skipping folders or `__MACOSX`), > 3 MiB expanded total, or > 3,840 KiB encoded storage size | Remove hidden/OS files, flatten directory count, compress images to WebP/JPEG, subset fonts |
| `WEB_PAGE_ENTRY` | No `index.html` / `index.htm` found at root (or multiple nested `index.html` files with none at root) | Place `index.html` directly at the ZIP root |
| `WEB_PAGE_SOURCE` | Contains `package.json`, `vite.config.*`, `.ts`/`.tsx`/`.jsx` files, or `<script src="...ts/tsx/jsx">` (and no root built entry) | Build/compile to plain static HTML/CSS/JS and exclude source config files |
| `WEB_PAGE_EXTERNAL` | `<script>`, `<link rel="stylesheet">`, or `<img>` points to plain `http://`, an unapproved host, or any external `<img>` URL | Bundle all images locally; load scripts/styles/fonts only via `https://` from the 6 approved CDNs |
| `WEB_PAGE_RESOURCE` | An HTML `<script src>`, `<img src>`, or `<link rel="stylesheet" href>` points to a local path missing from the ZIP | Fix relative path casing/typos or include the missing file in the ZIP |
| Viewer warning banner ("Some content could not load") | Runtime CSP violation (`securitypolicyviolation`) or rendered HTML + inlined assets exceeded 4 MiB | Remove external `fetch()`/image URLs and shrink large embedded assets |
