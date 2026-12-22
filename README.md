# Erdfox for Obsidian

An earthy theme for reading, writing, and code. Choose from seven dark and
ten light palettes, with clear text, quiet surfaces, Monaspace Neon for code,
and Mona Sans headings. All fonts are bundled for offline use.

## Default palettes

| Desert Muted - default dark | Limestone Light - default light |
|---|---|
| ![Default dark: Desert Muted, lighter sidebar ON](screenshot.png) | ![Default light: Limestone Light](screenshots/limestone-light.png) |

Without any plugins, Dark uses Desert Muted and Light uses Limestone Light. To select any
other palette, use the free [**Style Settings**](https://github.com/mgmeyers/obsidian-style-settings) community plugin; see
[Choose a palette](#choose-a-palette).

### Desert Muted: sidebar layout

The **Lighter sidebar, darker document** setting changes the layout, not the
palette. Both previews below use the default dark palette.

| ON (default) - lighter sidebar, darker document | OFF - darker sidebar, lighter document |
|---|---|
| ![Desert Muted with lighter sidebar ON](screenshots/desert-muted.png) | ![Desert Muted with lighter sidebar OFF](screenshots/desert-muted-swap-off.png) |

| Base color scheme | Default | Other palettes |
|---|---|---|
| Dark | Desert Muted | Sage, Sage Muted, Desert, Lichen, Limestone, Slate |
| Light | Limestone Light | Limestone Light Soft, and Sage, Desert, Lichen and Slate in Light and Light Soft |

The [Erdfox palettes](https://github.com/bojordan/erdfox-vscode) bring
[Nightfox](https://github.com/EdenEast/nightfox.nvim)-derived earth tones to
Obsidian and VS Code. Dark palettes use a **lighter sidebar and darker
document** by default. You can reverse that layout in Style Settings.

## Palettes

### Dark

| Desert Muted (default) | Desert |
|---|---|
| ![Desert Muted palette preview](screenshots/desert-muted.png) | ![Desert palette preview](screenshots/desert.png) |
| **Sage** | **Sage Muted** |
| ![Sage palette preview](screenshots/sage.png) | ![Sage Muted palette preview](screenshots/sage-muted.png) |
| **Lichen** | **Limestone** |
| ![Lichen palette preview](screenshots/lichen.png) | ![Limestone palette preview](screenshots/limestone.png) |
| **Slate** | |
| ![Slate palette preview](screenshots/slate.png) | |

**Muted** pulls a tone back toward Nordfox at lower saturation. **Lichen** and
**Limestone** are grayer takes on Sage and Desert. **Slate** is a cool
charcoal with a powder-blue accent and its own muted syntax colors.

### Light

Each tone comes in two styles. **Light** is built on Dayfox: darker text and
brighter syntax for bright rooms. **Light Soft** is Nordfox with its lightness
flipped: toned paper that keeps the dark palettes' contrast.

| | Light | Light Soft |
|---|---|---|
| **Limestone** (default: Light) | ![Limestone Light palette preview](screenshots/limestone-light.png) | ![Limestone Light Soft palette preview](screenshots/limestone-light-soft.png) |
| **Sage** | ![Sage Light palette preview](screenshots/sage-light.png) | ![Sage Light Soft palette preview](screenshots/sage-light-soft.png) |
| **Desert** | ![Desert Light palette preview](screenshots/desert-light.png) | ![Desert Light Soft palette preview](screenshots/desert-light-soft.png) |
| **Lichen** | ![Lichen Light palette preview](screenshots/lichen-light.png) | ![Lichen Light Soft palette preview](screenshots/lichen-light-soft.png) |
| **Slate** | ![Slate Light palette preview](screenshots/slate-light.png) | ![Slate Light Soft palette preview](screenshots/slate-light-soft.png) |

The theme does not override your
reading width or configured body text size. Fonts and their licenses are
embedded; no network requests are needed.

## Install manually

1. Create `<vault>\.obsidian\themes\Erdfox\`.
2. Copy `manifest.json` and `theme.css` into that folder.
3. Select **Erdfox** in **Settings -> Appearance -> Themes**. Reload Obsidian
   if it has not discovered the new manifest.
4. Choose Light or Dark as your base color scheme.

## Choose a palette

Erdfox has no palette menu of its own. Palettes are chosen with the
[Style Settings](https://github.com/mgmeyers/obsidian-style-settings)
community plugin, which reads the options the theme declares:

1. Open **Settings -> Community plugins** and turn on community plugins if
   Obsidian asks.
2. Select **Browse**, search for **Style Settings**, then install and enable it.
3. Open **Settings -> Style Settings -> Erdfox**.
4. Pick a **Light palette** and a **Dark palette**.

The two choices are saved independently. Obsidian's base color scheme
(**Settings -> Appearance -> Base color scheme**) decides which one is shown,
so you can, for example, use Desert Light Soft by day and Slate at night.
Changes apply immediately. If you disable Style Settings, the theme returns to
Limestone Light and Desert Muted, with the lighter sidebar layout enabled.

**Lighter sidebar, darker document** is on by default and affects only dark
palettes. Turn it off in **Settings -> Style Settings -> Erdfox** to use a
darker sidebar and lighter document. Saved Style Settings choices take
precedence over the defaults.

## How the palettes get here

All color math lives in [erdfox-vscode](https://github.com/bojordan/erdfox-vscode).
Its build writes each variant's colors by role (backgrounds, text, selection,
accent, hues, status and syntax) to `palettes/erdfox-<id>.json`; its
CONTRIBUTING guide documents the format. This repository vendors those files
unchanged in `palettes/` and maps the roles onto Obsidian's CSS variables in
`scripts/palettes.mjs`. Only two colors are derived there: the tinted status
backgrounds, and in dark palettes a softer line for workspace chrome (pane
dividers and the tab, title bar and status bar outlines), which is the border
blended 65% toward the sidebar background. Content borders such as tables, code
blocks and checkboxes keep the palette's border color.

The **Lighter sidebar, darker document** toggle in Style Settings works with any
dark palette and is on by default: it swaps the document and sidebar backgrounds
(and the selection colors that go with each), so the sidebar gets the lighter
color, even without the plugin.

`palettes/upstream.json` lists the variants to vendor and records the
erdfox-vscode commit they came from. To update them, commit the change in an
erdfox-vscode clone, then run:

```text
npm run sync -- --from <path to erdfox-vscode>
npm run build
```

`--from` defaults to `../erdfox-vscode`. The sync refuses to run while that
clone's `palettes/` has uncommitted changes, so the recorded commit always
matches the files, and it warns if the commit has not been pushed. Adding an id
to or removing one from `variants` adds or retires a palette.

## Build and check

Node.js 20 or later is sufficient. There are **no npm dependencies** and no
installation step.

```text
npm run build
npm run check
npm run package
npm run screenshots
```

`theme.css` and `preview.html` are generated from the vendored palettes,
`scripts/shared.css`, `scripts/preview.html`, and the checksummed fonts. Edit
those sources rather than the generated files. `npm run package` writes a
manual-install folder at `dist\Erdfox\` using an explicit file allowlist.

Open `preview.html` in a browser for a palette preview; append a palette id to
open it directly, for example `preview.html#desert-light`. Its sample content
is synthetic; the images are palette previews, not Obsidian screenshots.
Dark previews include a **Lighter sidebar** checkbox; append `?swap=off` before
the palette hash to start with it off, for example
`preview.html?swap=off#desert-muted`.
`npm run screenshots` captures every palette at 1024×576 into
`screenshots\<id>.png` with headless Edge or Chrome (set `BROWSER` to use
another Chromium browser) and copies the default dark palette, Desert Muted, to
`screenshot.png`. Dark previews use the default lighter sidebar layout.
It also captures `screenshots\desert-muted-swap-off.png` for the ON/OFF comparison.

## Publish manually

1. Review the author, stable theme name, README, and licenses.
2. Commit and publish this repository yourself. Nothing here auto-publishes.
3. Run `npm run check` and `npm run package`.
4. For an Obsidian directory submission, create a GitHub release whose tag
   exactly matches `manifest.json`'s version.
5. Attach `theme.css` and `manifest.json` to that release.
6. Submit through [Obsidian's Community directory](https://community.obsidian.md).

The minimum app version is the version used for development. Lower it only
after checking the older version. Desktop rendering is covered; mobile still
needs a hands-on check before claiming mobile parity.

## Credits and licenses

- Palettes: Erdfox by Bo Jordan, **MIT**, pinned in `palettes/upstream.json`.
  Erdfox derives from Nightfox by James Simpson / EdenEast (**MIT**) through
  malhar212's Nightfox Themes for VSCode (**MIT**).
- Obsidian mappings and build tooling: Bo Jordan, **MIT**, adapted from
  [Fox Suite](https://github.com/bojordan/obsidian-fox-suite).
- Monaspace Neon and Mona Sans fonts: **SIL OFL 1.1**, not MIT.

Full notices are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md),
`licenses/`, and the generated stylesheet. This is an independent theme with
no GitHub, Obsidian, or upstream-author endorsement.
