# NZLive runtime reference

Contents: messages from NotZ, package rules, how the page is loaded, what works, what does not, storage, content policy, known library problems.

## Messages from NotZ

The check scripts name the same problems with the codes in brackets.

| Message | Cause | Fix |
|---|---|---|
| Choose a ZIP file up to 2 MiB (`WEB_PAGE_INVALID`) | Not a `.zip`, larger than 2 MiB, damaged, or a file name with `\ : % ? #` | Shrink pictures, rename files, zip again |
| Include an index.html entry point in the ZIP (`WEB_PAGE_ENTRY`) | No `index.html` at the root, and not exactly one inside a folder | Zip the files, not the folder around them |
| This looks like source code (`WEB_PAGE_SOURCE`) | The ZIP holds a project (`package.json`, `.tsx`, `.jsx`) or the HTML loads such a file | Build the project and zip its output |
| Use up to 64 entries and 3 MiB expanded (`WEB_PAGE_ARCHIVE_LIMIT`) | Too many files, or too large once unpacked | Merge files, compress pictures, remove unused fonts |
| This project uses an outside file that is not allowed (`WEB_PAGE_EXTERNAL`) | An `<img>`, `<script>` or stylesheet points to another website | Bundle JavaScript and images. Only styles and fonts may use approved hosts. |
| A referenced file is missing (`WEB_PAGE_RESOURCE`) | The HTML points to a path that is not in the ZIP. Capital letters count | Correct the path or add the file |
| Some content could not load (while the page is open) | The page tried something the viewer blocks, or its pictures are too large | See "What does not work" |

## Package rules

- `index.html` at the root is safest. One single `index.html` inside a folder also works.
- Pictures and fonts grow by a third when NotZ stores them as text. The stored package may be 3840 KiB, which is why roughly 2.7 MiB of pictures is the practical ceiling even though 3 MiB may be unpacked.
- Each opened page may use about 4 MiB of stored data. A picture that appears ten times as `<img>` in the HTML counts ten times. For a repeated picture, use a CSS background in one rule.
- Paths are at most 256 characters and cannot contain `..`.

## How the page is loaded

NotZ keeps the files as text and builds one HTML document from them. Stylesheets are placed inline, scripts become `data:` addresses and pictures become `data:` images. The document opens in a sandboxed frame with no origin of its own, scripts and forms allowed, and a content policy that permits only packaged files and styles and fonts from the listed CDNs.

NotZ removes these before the page opens: `<iframe>`, `<object>`, `<embed>`, `<base>`, `<meta http-equiv>`, the `srcset` attribute, and `href` on links to other websites.

Opening another HTML file from the ZIP builds a fresh document. JavaScript variables are lost and `localStorage` stays.

## What works

- `localStorage`, and `sessionStorage` until the page closes
- `fetch()` for packaged json, csv, tsv and txt files. A missing file answers with status 404
- Relative picture paths, in HTML, in CSS `url()`, and when set later from JavaScript
- Packaged woff and woff2 fonts through `@font-face`
- Links between packaged HTML files, `#section` links and `location.hash`
- Forms with a `submit` handler that calls `preventDefault()`
- Canvas, `canvas.toDataURL()`, inline SVG, CSS animation, Web Audio tones, `<dialog>`

## What does not work

| Feature | What happens |
|---|---|
| `alert()`, `confirm()`, `prompt()` | Nothing is shown. `confirm` returns false and `prompt` returns null |
| `eval`, `new Function` | EvalError |
| `indexedDB`, `document.cookie` | SecurityError |
| `history.pushState`, `replaceState` | SecurityError |
| `import './file.js'` between packaged scripts | The script does not run |
| `@import` of a packaged stylesheet | Ignored |
| `XMLHttpRequest`, even for packaged files | Fails |
| `fetch()` to any website | Fails |
| Pictures from `blob:` addresses or websites | Do not appear |
| `<audio>` and `<video>` files | Do not play. These file types are dropped from the ZIP |
| `window.open`, downloads, `navigator.clipboard` | Blocked |
| Location, camera, microphone, notifications | Denied |

A blocked request can also show the user a "Some content could not load" notice, so remove such calls instead of catching their errors.

## Storage

- Values are strings. Keys and values together may use 256 KiB per person per page. Past that, `setItem` throws `QuotaExceededError`.
- Each person has their own data. When the owner shares a page as a template, the other person gets a private copy. In collaborative mode everyone works on the same data.
- NotZ saves a few seconds after the last change, and an account has about 140 saves a day. Do not write on a timer, on scroll or on every animation frame.
- In collaborative mode, changes merge key by key. If two people change the same key, the later save wins. New data from someone else appears when the user refreshes the page, and there is no `storage` event.
- The activity list turns `done:beach-towel` into "beach towel". A short prefix and a readable name give the best result.

## Content policy

```
default-src 'none'; script-src 'unsafe-inline' data:; worker-src 'none'; style-src 'unsafe-inline' <CDNs>; img-src data:;
font-src data: <CDNs>; frame-src about:; base-uri 'none'; form-action 'none'; connect-src 'none'
```

`<CDNs>` are the six hosts listed in SKILL.md, over https only. The frame has `sandbox="allow-scripts allow-forms"`.

## Known library problems

| Library | Problem | Use instead |
|---|---|---|
| Alpine.js, standard build | Needs `new Function` | The `@alpinejs/csp` build, or plain JavaScript |
| Vue with templates in the HTML | Compiles with `new Function` | Render functions, or a prebuilt bundle |
| React with Babel in the browser | Slow, and fragile here | A prebuilt bundle, or plain JavaScript |
| Client-side routers | Use `history.pushState` | Hash mode |
| Leaflet, Google Maps | Map tiles come from the network | A drawn SVG map, or a picture in the ZIP |
| Icon fonts from a kit script | Load files from another host | Inline SVG |
