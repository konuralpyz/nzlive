# NZLive Mobile UX & Viewer Chrome Checklist

NZLive pages open fullscreen inside NotZ on iOS and desktop/web, and also render inside a compact card preview before opening. Design for both contexts.

## 1. Viewport & Safe Areas

Always include `viewport-fit=cover`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
```

- On mobile, the viewer hides the status bar and runs edge-to-edge under the notch/Dynamic Island and home indicator.
- Apply top safe-area inset on sticky headers or top bars:
  ```css
  .topbar {
    padding-top: max(14px, env(safe-area-inset-top));
  }
  ```
- Prevent unwanted iOS text auto-scaling:
  ```css
  html { -webkit-text-size-adjust: 100%; }
  ```

## 2. Clearing the Floating Bottom Glass Dock

NotZ renders a floating glass navigation dock at the **bottom center** of the screen (Back + Close):
- Expanded height: **62px**
- Minimized height (shrinks automatically on any touch inside the page): **42px**
- Dock offset from screen bottom: `max(safe-area-inset-bottom - 8px, 12px)`

### Layout Rules
- **Scrollable pages:** Give `body` or the main scroll container generous bottom padding:
  ```css
  body {
    padding-bottom: calc(96px + env(safe-area-inset-bottom));
  }
  ```
- **Fixed bottom bars (timers, audio-less step controls, sticky CTAs):** Either place them above the dock:
  ```css
  .floating-bar {
    position: fixed;
    left: 14px;
    right: 14px;
    bottom: calc(76px + env(safe-area-inset-bottom));
  }
  ```
  and increase `body` bottom padding accordingly (e.g., `calc(168px + env(safe-area-inset-bottom))`), **or** prefer inline/top controls so nothing competes with the bottom glass pill.

## 3. Designing for the 240px Card Preview

Before a user opens an NZLive page fullscreen, NotZ shows a live **240px-tall non-interactive preview** of `index.html` directly inside the note card (`pointer-events: none`, scrolling disabled).

- Make the top `240px` look like an intentional cover/dashboard:
  - Strong title, key progress metric or visual hero image, clean contrast.
  - Avoid blocking splash screens, empty white top margins, or modal overlays on initial load—those make the card preview look broken.
  - Render meaningful initial state immediately (avoid leaving `"Loading..."` stuck if data is tiny; keep `fetch()` local so it resolves on the first frame).

## 4. Touch, Motion & Accessibility

- Minimum interactive hit target: **44×44 CSS px** for buttons, tabs, checkboxes, and nav links.
- Respect reduced motion:
  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { transition: none !important; animation: none !important; }
  }
  ```
- Provide clear `:focus-visible` outlines for keyboard users on NotZ Web.
- Avoid hover-only interactions—every action must work with single taps on touchscreens.

## 5. Asset Budgeting Tips

| Asset Type | Practical Budget | Recommendation |
|---|---|---|
| Hero / card photos | 40–150 KB each | Resize to 800–1200px wide, export as `.webp` (quality 78–82) or `.jpg` |
| Icons | 0–20 KB total | Inline `<svg>` (cleanest, zero extra ZIP entries, instant render) |
| Fonts | 0 KB or ≤ 150 KB | Use system font stack, Google Fonts CDN, or latin/latin-ext subset `.woff2` |
| Data files (`.json`/`.csv`) | ≤ 200 KB | Keep clean structured data in `data/*.json` and read via `fetch()` |
| Total ZIP entries | ≤ 25 ideal (hard cap: 64) | Inline small SVGs/icons; avoid dozens of tiny separate asset files |
| `localStorage` state | ≤ 50 KB ideal (hard cap: 256 KiB) | Save compact IDs/timestamps/flags, never full static catalog copies or images |
