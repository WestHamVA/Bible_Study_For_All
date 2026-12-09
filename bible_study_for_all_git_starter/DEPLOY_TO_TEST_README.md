# Bible Study For All — v3.1 Drop-In Package (`test` Branch)

Copy the contents of this archive directly into `bible_study_for_all_git_starter/` on the `test` branch to preview on Cloudflare (`https://bible-study-for-all-test.dntrlwlak2929.workers.dev`), then open a PR to `main`.

## Included Files
- `index.html` — v3.1 Warm Editorial PWA (preserves all v3 contracts: `parseVerseTuple`, split manifests + fallback, Playwright smoke selectors, Leader Mode hidden by default). Adds custom app icon, auto-detected PWA Install button (1-tap Android/Desktop, 2-step iOS Safari), and Option A Report / Feedback modal with optional locally remembered contributor email.
- `sw.js` — `bsfa-v3.1` Service Worker (auto-purges `bsfa-v3`, pre-caches icons, preserves Network-First HTML & all 3 manifest variants).
- `manifest.webmanifest` — Warm Editorial (`#FAF9F6` / `#2C221E`) standalone manifest with 192x192 & 512x512 icons.
- `icons/apple-touch-icon.png` (180x180), `icons/icon-192.png` (192x192), `icons/icon-512.png` (512x512).

## Connecting the Hidden Report Endpoint (1-Minute Setup)
In `index.html` (Section 10 near the bottom), set:
- `REPORT_ENDPOINT`: `'https://api.web3forms.com/submit'` (or your Cloudflare Worker URL)
- `REPORT_ACCESS_KEY`: your Web3Forms key (linked to `yourname+bsfa-reports@gmail.com` with a Gmail filter `Skip Inbox -> Apply Label: BSFA Reports`).
