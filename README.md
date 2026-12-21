# NZLive skill for NotZ

Build your own mini apps and open them inside your notes.

[NotZ](https://usenotz.com) is a notes app for iPhone, iPad and the web. With NZLive, a note card can open a small web page: a trip plan, a recipe, a workout log. This skill teaches your AI assistant to make those pages, check them and pack them as a ZIP that NotZ accepts. You don't need to know how to code.

![Six example apps: trip route, recipe card, reading shelf, budget book, strength plan and gym notebook](docs/examples.webp)

[Türkçe](README.tr.md)

## Install

**Claude app.** Download `nzlive.skill` from the [latest release](https://github.com/konuralpyz/nzlive-skill/releases/latest) and upload it under Skills in the settings.

**Claude Code.**

```
/plugin marketplace add konuralpyz/nzlive-skill
/plugin install nzlive@nzlive
```

**Codex, Cursor and other agents.**

```bash
npx skills add konuralpyz/nzlive-skill
```

You can also copy the `skills/nzlive` folder into your agent's skills directory.

## Use

Tell your assistant what you want:

> Make an NZLive page for our weekend in Lisbon, with a packing list we can both tick.

You get a ZIP file. In NotZ, open a folder, tap the NZLive button next to the new note button and choose the file. The page becomes a card in that folder. Adding pages needs NotZ+ Pro.

## Example apps

Six finished apps come with the skill. Your assistant uses them as starting points, and you can add them to NotZ as they are. Every one saves what you do and works offline.

| App | What it does | Download |
|---|---|---|
| Trip route | Stops with photos, tips and a visited mark | [English](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/trip-route.zip), [Turkish](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/gezi-rotasi.zip) |
| Recipe card | Servings that rescale the amounts, step photos, a timer | [English](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/red-lentil-soup.zip), [Turkish](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/mercimek-corbasi.zip) |
| Reading shelf | A cover shelf with progress for every book | [English](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/reading-shelf.zip), [Turkish](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/okuma-rafi.zip) |
| Budget book | What's left for the month, by category | [English](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/budget-book.zip), [Turkish](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/butce-defteri.zip) |
| Strength plan | Sets, weights and a rest timer | [English](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/strength-plan.zip), [Turkish](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/guc-programi.zip) |
| Gym notebook | Form cues and your last weight for each exercise | [English](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/gym-notebook.zip), [Turkish](https://github.com/konuralpyz/nzlive-skill/releases/latest/download/salon-defteri.zip) |

## Write the code yourself

Start from [`assets/starter`](skills/nzlive/assets/starter), a small page with saving already in place. The main rules:

- One ZIP up to 2 MiB, 3 MiB unpacked and 64 files, with `index.html` at the top.
- Pictures, styles and scripts go in the ZIP. The page has no internet access.
- Save to `localStorage` with one key per item, so two people can use a shared page together.
- Use plain JavaScript in one file. `eval`, imports between your own files and `alert` do not work.
- Keep 60 px free at the top and 110 px at the bottom.

[SKILL.md](skills/nzlive/SKILL.md) has the full guide, and [runtime.md](skills/nzlive/references/runtime.md) explains every message NotZ can show.

Check and pack a folder with Node 18+ or Python 3. Neither needs anything installed:

```bash
node skills/nzlive/scripts/nzlive-tool.mjs pack ./my-page my-page.zip
python skills/nzlive/scripts/check_nzlive.py ./my-page --zip my-page.zip
```

## License

The code and text are under the [MIT license](LICENSE). Fonts, photos and the NotZ name have their own terms, listed in [NOTICE.md](NOTICE.md).
