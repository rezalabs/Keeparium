# Keeparium

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE) [![CI](https://github.com/rezalabs/Keeparium/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rezalabs/Keeparium/actions/workflows/ci.yml)

**A private, offline-first expiry ledger for food, medicine, cosmetics, and documents.** Keeparium keeps everything that carries a best-before date in one urgency-first list, so nothing is forgotten at the back of the shelf.

**Live app: <https://rezalabs.github.io/Keeparium/>**

![The Keeparium ledger, with entries for food, medicine, cosmetics, and documents](docs/screenshot.png)

Keeparium runs entirely in your browser. There is no account, no server, and no tracking. Every entry lives in your own device's database (IndexedDB), the whole app installs to your home screen, and it keeps working with no connection at all. There is nothing to sign up for and nothing to pay for.

Keeparium is at version 0.1.0. Versions below 1.0.0 may change behavior and the backup file format between releases, so keep a backup of data you care about.

## Highlights

- **Works offline.** A service worker precaches the app on the first visit, so it loads instantly with no network.
- **Installs as an app.** Add it to your home screen or desktop. It opens in its own window with its own icon.
- **Private by design.** Entries never leave the device, and the app makes no network requests beyond loading its own files.
- **Six languages.** English, Spanish, French, German, Portuguese, and Indonesian, detected from your browser and switchable in Settings.
- **Locale-aware throughout.** Dates, numbers, and units are formatted with `Intl`, so a Brazilian visitor and a German visitor each read the ledger in their own conventions.
- **Urgency-first ledger.** Entries sort by what expires soonest, with a clear fresh, expiring, or expired signal on every card.
- **A measured shelf life.** Each card leads with the time remaining and carries a shelf life ruler that shortens as the days run out.
- **Smart filtering.** Filter by status from the count tabs, narrow by category, and search by name, place, note, or category.
- **Reminders.** Optional web notifications raise a digest of urgent entries when you open the app, where the browser supports it.
- **Dark mode.** Follows your system by default, with a manual override.
- **Backup and restore.** Export everything to a JSON file and import it on any device.

## Getting started

Requires **Node 22.23.4 or newer**, and nothing else. There is no backend, no database server, and no environment variable you must set.

```bash
npm install      # install dependencies
npm run dev      # start the dev server at http://localhost:4321
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the dev server at `http://localhost:4321` |
| `npm run build` | Build the static site, then generate the service worker into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run check` | Type-check and lint the Astro and Svelte sources; must report 0 errors, 0 warnings, and 0 hints |
| `npm run build:icons` | Rebuild the PNG icons in `public/` from the vector sources in `scripts/` |
| `npm run astro` | Run the Astro CLI directly |

### Rebuilding the icons

The PNG icons under `public/` are generated from `scripts/icon.svg` and `scripts/icon-maskable.svg`:

```bash
npm run build:icons
```

`public/favicon.svg` and the mark inside `scripts/icon.svg` are the same drawing, so keep them in step when the mark changes.

## Using Keeparium

1. **File an entry.** Use the **File an entry** button in the header on a wide screen, in the dock at the bottom on a phone, or in the empty-state panel. The name and expiry date are required; a row of quick presets sets the date from three days to one year ahead. Category, quantity and unit, location, and notes are optional.
2. **Read the ledger.** Each entry shows the time remaining as days, weeks, or months, the status word, the exact date, and the shelf life line. The four counts above the list show the whole ledger and its expired, expiring, and fresh entries; select one to filter the list.
3. **Narrow the list.** Search matches the name, location, note, and category. The two menus below the search field filter by category and sort by soonest, most recently added, or name.
4. **Edit or delete.** Select an entry to open it. **Delete** is in the sheet, and the toast that follows offers **Undo**.
5. **Adjust the settings.** Theme, language, the expiring-soon window (three days to one month), reminders, backup export and import, and clearing all data live in Settings.

Reminders ask for the browser's notification permission. With them on, Keeparium shows one digest notification listing the entries that are expired or expiring soon each time you open the app. Because there is no server, nothing is delivered while the app is closed.

## Your data and privacy

Everything you add is kept in an IndexedDB database named `keeparium`, local to this browser and origin. Clearing site data, closing a private window, or removing the app erases it, so use **Settings → Export backup** regularly if you want to keep a copy or move entries to another device.

- No account, no server, no analytics, and no third-party requests at runtime. The fonts are self-hosted, the icons are inline, and the app ships no tracker. The host that serves the files, such as GitHub Pages, sees ordinary requests for them, as it does for any website.
- Sharing an entry is the one way its name and expiry date can leave the device. It happens only when you select the share button, and it hands the text to your device's share sheet, or copies it to the clipboard where there is no share sheet.
- The backup is a plain JSON file you control, marked with `"app": "keeparium"`. Importing adds the backup's entries and categories to what is already there: categories are de-duplicated by name, imported entries are re-pointed at the matching category (an entry whose category the backup does not define is filed under Other), and entries are always added, so importing the same file twice lists its entries twice. The backup's settings replace the current ones.
- Every imported field is checked for its type and range before it reaches the database, and unknown fields are dropped. A category colour must be a six-digit hex value and a category icon must be one the app knows, or a fallback is used.
- The browser holds the data, so a private window that blocks IndexedDB cannot keep a ledger.

## Deploying your own copy

The build is a plain static site. `astro.config.mjs` reads two environment variables:

| Variable | Meaning | Default |
| --- | --- | --- |
| `SITE_ORIGIN` | The origin the site is served from, used for canonical and social-preview URLs | `https://rezalabs.github.io` |
| `BASE_PATH` | The sub-path the site is served under, such as `/Keeparium`, or empty for the root of a domain | empty |

```bash
npm run build                                                      # root of rezalabs.github.io
SITE_ORIGIN=https://example.com BASE_PATH=/ledger npm run build   # https://example.com/ledger/
```

`npm run build` emits `dist/`, including `dist/sw.js`, and the service worker generator reads the same `BASE_PATH`. Upload the contents of `dist/` to any static host. The service worker precaches every HTML, script, style, image, manifest, and font file in `dist/`, so no server-side routing rule is needed beyond serving `index.html` for the app's root path. The app needs HTTPS, because service workers and notifications are restricted to secure origins (`localhost` counts as secure).

The reference deployment at <https://rezalabs.github.io/Keeparium/> is built and published by [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) on every push to `main`. That workflow takes the origin and base path from the repository's Pages settings, so it keeps working unchanged if the Pages site later moves to a custom domain.

## Adding a language

1. Copy `src/lib/i18n/en.ts` to a new file and translate the values. The catalog is typed as `Record<MessageKey, string>`, so a missing or misspelled key is a compile error rather than a silent fallback.
2. Add the new code to `LOCALES` and its endonym to `LOCALE_NAMES` in `src/lib/i18n/index.ts`, then register the catalog in `CATALOGS`.

Plural forms are chosen through `Intl.PluralRules` between the `_one` and `_other` keys of each plural entry.

## Project structure

```text
src/
  components/    Svelte UI: App, ItemCard, ItemForm, SettingsView, and friends
  lib/
    i18n/        Locale store, translator, and the six message catalogs
    db.ts        Dexie database, seeding, backup export and import
    date.ts      Local-day date helpers and Intl formatting
    units.ts     Unit keys, CLDR unit formatting, localized labels
    stores.ts    Reactive stores backed by Dexie liveQuery
  styles/        Design tokens, global base styles, and UI primitives
  pages/
    index.astro  The single page: declares the fonts, loads styles, renders the App island
scripts/
  generate-sw.mjs   Builds the offline service worker (Workbox) from dist/
  build-icons.mjs   Rasterizes the vector icons into public/*.png
public/          Static assets: manifest, icons, favicon, robots
docs/            The README screenshot
.github/         CI, security scan, Pages deployment, and release workflows
```

| Concern | Choice |
| --- | --- |
| Framework | [Astro](https://astro.build) (static output) |
| UI | [Svelte 5](https://svelte.dev) (single island) |
| Storage | [Dexie](https://dexie.org) over IndexedDB |
| Styling | Hand-written CSS with a design-token system |
| Fonts | Self-hosted through `@fontsource-variable` |
| PWA / offline | A Workbox service worker generated at build |

No CSS framework and no backend.

## Accessibility and design notes

Keeparium takes its look from the things it tracks: the printed labels and date codes on packaging, set out on a shelf. It works to a single rule: colour means one thing, and that thing is how much shelf life is left.

- Archivo carries every word and figure, with its width axis setting page titles condensed and entry names semi-condensed so long names fit. Doto, a dot-matrix face like printed date codes, is used only for the large countdown numerals.
- The chrome is one warm neutral family, and the primary action is set in the ink itself, so the only saturated colours on screen are the status hues: green for fresh, amber for expiring, red for expired. Category hues are mixed down toward the ink, so identity never competes with urgency.
- Keyboard operable throughout, with a visible focus ring and a focus trap in every dialog and sheet.
- Buttons and fields are 44px tall, small buttons are 38px, and chips and segmented options are 32 to 36px. The reminder switch is 48 by 30px. All of them exceed the 24px WCAG 2.2 AA target minimum.
- Text meets WCAG AA contrast in both themes; `--ink-3` is the lightest value allowed on text, `--ink-4` is never used for it, and control borders clear 3:1 on the canvas and on the surfaces they sit on.
- Forced-colours mode keeps control borders, focus rings, and the selected status filter visible.
- Status is never carried by colour alone: every status also has a text label.
- Respects `prefers-reduced-motion` and `prefers-color-scheme`, and the document `lang` follows the active locale.
- No horizontal scroll at 320px.

## Third-party code

Keeparium is MIT-licensed. The built site redistributes two SIL OFL typefaces, Dexie, Svelte, the Astro client runtime, Workbox, and Lucide icon path data, so their notices and license texts are reproduced in [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).

## How this project was built

AI coding tools assisted parts of this codebase. Every change was reviewed by a human maintainer, who remains responsible for the code and for its license compliance, and AI involvement does not transfer authorship or liability.

## Contributions

Keeparium does not accept contributions. Pull requests are closed without review, and there is no contribution process, code of conduct, or roadmap to follow.

## Support

Keeparium is maintained in spare time, so a reply can take a few days, and a reply is not guaranteed. You may open a [bug report](https://github.com/rezalabs/Keeparium/issues/new/choose) when something in the app behaves incorrectly. Search the existing issues first, and include the version shown at the bottom of Settings, your browser and operating system, whether the app is installed or open in a tab, the steps that show the problem, and any console output with personal data removed. Never paste a backup file; describe its shape instead.

## Security

Please do not open a public issue for a security problem. Report it privately through [GitHub's private vulnerability reporting](https://github.com/rezalabs/Keeparium/security/advisories/new); the details are in [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE), copyright RezaLabs ([rezalabs.com](https://rezalabs.com)). Free to use, modify, and share.
