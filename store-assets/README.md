# Store listing images

- `store_1.png` to `store_5.png`, 1280x800: screenshots for the Chrome Web Store and Firefox Add-ons.
- `promo_small.png`, 440x280, and `promo_marquee.png`, 1400x560: Chrome Web Store promo tiles.

All are 24-bit PNG without alpha, which `render.mjs` checks.

Sources are in `src/`: one HTML file per image, a shared `store.css`, and
`stub.js`, which fakes the extension API so the real built popup, settings page
and on-page card render with made-up example data. The right-click menu and the
desktop notification are browser and system UI, so those two are drawn in HTML.

Render on Windows from the repository root. This uses headless Microsoft Edge
with a throwaway profile.

```sh
npm run build:chrome
node store-assets/src/render.mjs
npm run clean
```

Keep counts, quotas and version numbers out of the images. `stub.js` hides the
ones the extension shows.
