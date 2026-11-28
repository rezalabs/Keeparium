# Changelog

All notable changes to Keeparium are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-11-28

The first public release. Versions below 1.0.0 may change behavior and the backup file format between releases.

### Added

- An expiry ledger for food, medicine, cosmetics, and documents, stored in the browser's own IndexedDB database with no account and no server.
- An urgency-first entry list: entries sort by what expires soonest and carry a fresh, expiring, or expired status.
- A countdown stub on every entry that reads in days up close, weeks in the middle distance, and months for the long tail, plus a shelf life line that shortens as the date approaches.
- Status count tabs, a category filter, free-text search across name, place, note, and category, and sorting by soonest, most recently added, or name.
- An entry sheet with quick date presets, optional quantity and unit, location, and notes, plus delete with undo.
- Six interface languages (English, Spanish, French, German, Portuguese, and Indonesian), detected from the browser and switchable in Settings.
- Locale-aware dates, numbers, and units through `Intl`, including CLDR plural forms and unit names.
- Light, dark, and automatic themes, following the system setting unless overridden.
- A configurable expiring-soon window from three days to one month.
- Optional reminders that raise a digest notification for urgent entries when the app is opened.
- Backup export to a JSON file and import with per-field validation, category de-duplication, and category re-mapping.
- Installable as a home-screen or desktop app, with a generated service worker that precaches the whole app for offline use.
- Keyboard support throughout, a focus trap in every dialog and sheet, forced-colours support, and reduced-motion support.
- A GitHub Pages deployment at <https://rezalabs.github.io/Keeparium/>, built from the same source as a root-domain build through the `BASE_PATH` and `SITE_ORIGIN` environment variables.
- A branded 404 page for an address that matches no file, which returns to the app.

[Unreleased]: https://github.com/rezalabs/Keeparium/compare/v0.1.0...HEAD

[0.1.0]: https://github.com/rezalabs/Keeparium/releases/tag/v0.1.0
