# Keeparium: project notes

- A detached Astro dev process can keep port 4321 occupied; run `npx astro dev stop` before restarting `npm run dev`.
- Svelte 5: a bare attribute on a component (`<ModalShell onClose>`) passes the boolean `true`, not the local variable. Write `{onClose}`.
- `npm run check` is the type and accessibility gate; it must report 0 errors, 0 warnings, and 0 hints.
- Tint a status or category hue toward a neutral with `color-mix(in oklab, …)`; `in oklch` rotates the hue toward the neutral's (a red track turns tan).
- `docs/screenshot.png` must be captured from `npm run preview`; the dev server injects the Astro dev toolbar into the page and into the image.
- Astro 7 needs Node 22.23.4 or newer, which `engines` in `package.json` and the CI matrix floor state.
- `import.meta.env.BASE_URL` has no trailing slash under a sub-path (`/Keeparium`), so build every asset URL from `APP_BASE` in `src/lib/constants.ts`, never from `BASE_URL` directly.
- `BASE_PATH` and `SITE_ORIGIN` configure both `astro build` and `scripts/generate-sw.mjs`; set them for the whole `npm run build`. In Git Bash on Windows, prefix the command with `MSYS_NO_PATHCONV=1` or `/Keeparium` is rewritten to a Git install path.
- A release needs the same version in `package.json`, `package-lock.json`, `APP_VERSION` in `src/lib/constants.ts`, and a dated `CHANGELOG.md` section; `.github/workflows/release.yml` rejects a tag where they differ.
