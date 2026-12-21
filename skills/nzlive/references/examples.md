# Finished examples

Six complete NZLive apps in `assets/examples/`. Each folder passes the check scripts as it is and can be packed straight away. Copy the closest one and rework it, or open one to see how a single part is done.

| Folder | What it is | Borrow it for |
|---|---|---|
| `trip-route` | Two days in Istanbul, with photo cards per stop | Itineraries, event schedules, checklists in order |
| `red-lentil-soup` | A recipe with servings, a shopping list, step photos and a timer | Recipes, how-to guides, anything with amounts |
| `reading-shelf` | Six book covers, progress per book, a week chart | Collections, courses, series, wish lists |
| `budget-book` | A gauge, photo categories and an expense sheet | Trackers with a limit, points, savings goals |
| `strength-plan` | Weekly training with sets, weights and a rest timer | Routines, habits, practice logs |
| `gym-notebook` | A photo list that opens into detail pages | Reference cards, plant care, vocabulary, guides |

## How to rework one

1. Copy the folder and give it a new name.
2. Replace the data at the top of `app.js`. Everything the page shows comes from there.
3. Keep one language. The examples write each text as `T('Türkçe', 'English')` and read `<html lang>` to choose. For a single language, set `lang` and replace each call with plain text.
4. Swap the pictures in `img/`, using the same proportions, and delete the ones you no longer use.
5. Change the look: the color variables in `:root`, the typeface in `fonts/` with its `@font-face` rules, and the shape of the main element. If the result still looks like the example, go further.
6. Rename the storage keys to suit the new subject, and keep one key per item.

## Where to find each technique

| Technique | Look in |
|---|---|
| One storage key per item, with readable names | All of them. The keys are listed at the top of each `app.js` |
| A photo header that runs under the status bar | `trip-route/style.css`, `.top` |
| Tabs that stay at the top while scrolling | `trip-route/style.css`, `.bar` |
| Text that expands in place | `trip-route/style.css`, `.tip` |
| A stepper that recalculates amounts | `red-lentil-soup/app.js`, `ciz` |
| A countdown that stays correct if the phone sleeps | `red-lentil-soup/app.js`, the `#z` handler |
| A note field that saves when typing pauses | `red-lentil-soup/app.js`, the end of the file |
| A sideways shelf that snaps | `reading-shelf/style.css`, `.raf` |
| A gauge drawn with SVG | `budget-book/index.html` and `.yay` in its styles |
| A bottom sheet built with `<dialog>` | `budget-book/style.css`, `dialog` |
| A fixed bar that clears the NotZ bar | `strength-plan/style.css`, `.din` |
| Detail pages without a router | `gym-notebook/app.js`, `ac` and `liste` |

## Credits

The photos in `trip-route` and `strength-plan` come from Unsplash. The pictures in the other four were generated for these examples, and their books and authors are invented. Replace all of them when you build something for a user. Each `fonts/` folder has the license of its typefaces in `OFL.txt`; keep that file next to the fonts.
