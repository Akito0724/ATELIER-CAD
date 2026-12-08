# ATELIER CAD — source

The app is a single self-contained `index.html` (works offline, from `file://`) wrapped in Electron.
It is built from the files in `src/`.

## Build

    node build.mjs           # -> dist/app/   (the Electron "resources/app" folder)
    node build.mjs --asar    # also dist/app.asar

`src/index.template.html` lists every source file with `@@include(path)`; the build inlines them in
that order. All scripts share one scope (one IIFE), so functions defined in one file are visible in
the others; the include order is the execution order.

## Layout of src/

| folder | contents |
|---|---|
| `head/` | scripts that must run before the first paint (error hook, theme, UI scale) |
| `styles/base.css` | styles for drawing panels, dialogs and pop-overs |
| `styles/shell.css` | the application frame: top bar, tool bar, context bar, inspector, status bar, menus, palette; colour tokens for both themes |
| `markup/` | the HTML: `topbar.html` (top bar, tool bar, context bar), `main.html` (canvas + inspector), `statusbar.html`, `menus.html` (pop-over menus, palette), `dialogs.html` |
| `js/modules/` | geometry, document model, file formats (DXF, native), output |
| `js/app/` | the editor: state, tools, pointer/keyboard input, rendering, panels |
| `js/features/` | self-contained features (holes, bolts, nest, SVG/PNG export, BOM, command line, guide, samples ...) |
| `js/shell/` | behaviour of the frame: menus, inspector tabs, context chip, snap chips, command palette, theme |

## Colours

Colours are CSS custom properties defined once per theme at the top of `styles/shell.css`
(`--bg --chrome --panel --field --hover --border --border2 --text --muted --accent --accent-soft
--accent-text --accent-strong --danger --warning ...`). Canvas colours for the screen are mapped in
`js/app/state.js` (`screenInk`); printed/exported output keeps its own colours.

## Saved data that must keep its names

Document fields `assembly42` and `part42`, and the localStorage keys `atelier-*` (including
`atelier-ui-v041` and `atelier-cad-theme-pref60`) are read from users' existing files and settings.
Do not rename them.

## Tests

    bash tests/run_all.sh

Builds, then runs every check (geometry regressions against `tests/baseline/orig.html`, DXF/SVG output,
holes, bolts, nesting, the shell, themes, settings migration, first run, desktop main process).
`tests/t_visual.js` compares screenshots with the 0.61 baseline; `tests/t_dialogs_shots.js <tag>` takes
screenshots of every dialog for review.

## Tools

- `tools/css_guard.js` — records the computed style of every element in 12 states and reports what a
  stylesheet change would alter. Use it before any CSS clean-up.
- `tools/css_reduce.js` + `tools/css_candidates.py` — remove rules or `!important`s only where the guard
  shows no change.
- `tools/asar_pack.py` — packs `dist/app` into `app.asar` (same layout as electron-builder).

## Links and release notes

- The BOOTH URL goes in five places: `PROJECT_LINKS` in `src/js/app/wiring.js` and `LINKS` in
  `electron/main.cjs` (the main process only opens URLs from its own list), `SUPPORT_URL` in `docs/index.html`,
  `.github/FUNDING.yml` and the README. The support buttons stay hidden while it is empty.
- The web site is `docs/index.html` (GitHub Pages: Settings -> Pages -> Deploy from a branch -> main, /docs).
  Its download buttons ask the GitHub API for the latest release, so they need no change per version.
- `node tools/readme_shots.js` (after `node build.mjs`) refreshes the README screenshots in `docs/images/`;
  `--site` makes the 2x .webp ones the web site uses.
- A release must ship Electron's `LICENSE` and `LICENSES.chromium.html` next to the executable.

## Installer

`.github/workflows/release.yml` builds the Windows installer on GitHub Actions (electron-builder, NSIS,
per-user install into `%LOCALAPPDATA%\Programs\ATELIER CAD`). Settings are in the root `package.json`;
extra installer steps (clean-up of the pre-0.66 hand-made install, the 互換起動 shortcut) are in
`build-resources/installer.nsh`.

1. Set the version in `electron/package.json` (and the About text in `src/markup/dialogs.html`, CHANGELOG).
2. Commit, then `git tag v<version> && git push origin v<version>`.
3. The workflow makes a draft release with `ATELIER-CAD-Setup-<version>.exe`; check it and publish it.

Or without a tag: Actions -> Build installer -> Run workflow (release on) publishes `v<version>` with the installer.

Locally (on Windows): `npm install && npm run dist`.
