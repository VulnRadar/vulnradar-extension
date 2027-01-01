# VulnRadar Browser Extension

Scan the site you are on for security problems, from the browser toolbar. Powered by [VulnRadar](https://vulnradar.dev).

[Chrome Web Store](https://chromewebstore.google.com/detail/nbmifpplhhejdfokaglpomdnbaifngfj), [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/vulnradar-website-scanner/), [Documentation](https://vulnradar.dev/docs/extension), [Releases](https://github.com/VulnRadar/vulnradar-extension/releases), [Changelog](CHANGELOG.md)

<p>
  <img src="store-assets/store_3.png" width="32%" alt="The card on a page, showing the danger score of the last scan of that site">
  <img src="store-assets/store_4.png" width="32%" alt="The right-click menu entry that scans a link without opening it">
  <img src="store-assets/store_5.png" width="32%" alt="A desktop notification listing the findings of a finished scan">
</p>

## Features

- **Scan the current page** from the toolbar icon, or **any link** from the right-click menu
- **18 check families**, each switchable, plus an optional port and service sweep
- **Quick or deep** scans, the latter crawling pages of the same origin
- **Every finding explained:** the evidence, why it matters and how to fix it
- **Export** a scan as PDF, SARIF, Markdown or JSON
- **History per site**, with the trend against the previous scan and one-click rescan
- **A card on the page** for sites that were scanned before, which you can snooze or mute, or use to open the alert settings. The card is drawn inside the page, so a page can hide or imitate it; the toolbar badge and the popup are the ones to trust
- **Optional auto-scan** and notifications above a severity you choose
- Light, dark and system themes

**Requirements:** Chrome 120 or newer (and Chromium browsers at that version: Edge, Brave, Arc, Opera), Firefox 140 or newer, or Firefox for Android 142 or newer. The toolbar popup opens with Ctrl+Shift+U (Command+Shift+U on Chrome for macOS). Safari is not supported.

## Getting started

1. Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/nbmifpplhhejdfokaglpomdnbaifngfj) or [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/vulnradar-website-scanner/).
2. Create an API key at [vulnradar.dev](https://vulnradar.dev/profile?tab=developer&dtab=api-keys): Profile → Developer → API Keys → Create key.
3. Open the extension's Options, paste the `vr_live_…` key and press **Test & Save**.
4. Visit a site, click the toolbar icon and press **Scan this page**.

## What leaves the browser

Nothing about a page is sent until you agree, once, to the scanning rules: only scan sites you own or have permission to test, the responsibility is yours, and you accept the [Terms](https://vulnradar.dev/legal/terms), [Privacy Policy](https://vulnradar.dev/legal/privacy) and [Acceptable Use Policy](https://vulnradar.dev/legal/acceptable-use). The welcome page, the popup and Options ask until you do. The extension does not run in private windows.

Requests go to `https://vulnradar.dev/api/v4/*`, or to the instance you build for (VulnRadar 4.0 or newer), with your API key as a Bearer token. Besides the key check, which runs when the browser starts and whenever the popup or Options open, two kinds of request are made without you clicking anything:

- **Site Alerts** (on by default): for each public page you open, at most once every 45 seconds per site, the hostname and the page's address **without its query string or fragment**. A path with a secret in it (a long token, a UUID or a JWT as one segment, as in a password-reset link) is cut to the site's root. It reads existing scans only; nothing is scanned. The site name and the address without its query string are kept on this device for a short time so the card can come back. No request is made for `localhost`, an IP address, or a name ending in `.localhost`, `.local`, `.internal`, `.lan`, `.test` or `.home.arpa`, or with no dot at all.
- **Auto-scan** (off by default): the page address without its fragment. An automatic scan skips the sites of the major search engines (so it does not send searches made there), the same private addresses, and any address with a token, code, key, secret, signature, OTP, reset or session in its query string or a secret in its path, and it never runs active probing or the port sweep, whatever Options says. It runs at most once per site per cooldown (6 hours unless you change it) and at most once per throttle interval across all sites.

A scan you start yourself (the popup, the right-click menu, the card's "Scan this site") sends the address you scan, without its fragment and without any user name and password.

Every scan the extension starts is sent as private, so its findings are not published on the site's public page on vulnradar.dev, whatever your account's default is. Such a scan does not count toward what Site Alerts shows other people, and once your own saved result expires, the card on that site falls back to public scans. The extension cannot publish a scan; do that on the website.

## Permissions

Both manifests request exactly this set, and a test fails if this table and the manifests disagree.

| Permission                           | Why                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------- |
| `storage`                            | API key, preferences, mute lists and the scan caches, in `browser.storage.local`              |
| `alarms`                             | Keep-alive only: a short repeating alarm stops the browser suspending the background mid-scan |
| `notifications`                      | A notification when a scan finishes and meets your severity threshold                         |
| `tabs`                               | Read a tab's address: for the popup's Scan button, Site Alerts and auto-scan                  |
| `contextMenus`                       | The "Scan this link with VulnRadar" right-click entry                                         |
| `downloads`                          | Save an exported report, handed over as a `data:` URL                                         |
| `http://*/*`, `https://*/*` (script) | `content.js` runs on web pages you visit, in the top frame only, never on `file:///`          |
| `__API_HOST__/*` (host)              | API calls, to `https://vulnradar.dev` by default or to the instance you build for             |

There is no `scripting`, `activeTab`, `webRequest`, `cookies` or `history` permission, and no optional permissions. No data is sent to any other origin.

## Building from source

You need Node.js 22.12 or newer (CI uses the version in `.nvmrc`).

```bash
git clone https://github.com/VulnRadar/vulnradar-extension.git
cd vulnradar-extension
npm ci
npm run build
```

`npm run build` builds `dist-chrome/` and `dist-firefox/`, zips each as `vulnradar-{browser}-vX.Y.Z.zip`, and writes `vulnradar-extension-vX.Y.Z-source.zip`, the source package for Mozilla's review. `npm run build:chrome` and `npm run build:firefox` build one target without zipping.

To load a build:

- **Chrome:** open `chrome://extensions/`, turn on Developer mode, choose **Load unpacked** and select `dist-chrome/`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select `dist-firefox/manifest.json`. Temporary add-ons are removed when Firefox restarts.

### Self-hosted VulnRadar

Set `VULNRADAR_API_HOST` to your instance's origin (scheme, host and optional port, no path):

```bash
VULNRADAR_API_HOST=https://vulnradar.example.com npm run build
```

That one value sets the API calls, the deep links, `host_permissions`, `homepage_url` and the `connect-src` of the content security policy. Create the key on your instance, under Profile → Developer → API Keys. The store builds talk to `https://vulnradar.dev`.

## Contributing

Bug reports and ideas are welcome in [issues](https://github.com/VulnRadar/vulnradar-extension/issues). [CONTRIBUTING.md](CONTRIBUTING.md) covers the checks, how the extension is put together, and how a version is released or rolled back.

## Releases

Every [release](https://github.com/VulnRadar/vulnradar-extension/releases) holds the Chrome and Firefox packages, the source package, an SBOM and a signed `sha256sums.txt`. Verify a download with [cosign](https://github.com/sigstore/cosign):

```bash
cosign verify-blob \
  --bundle sha256sums.txt.cert \
  --certificate-identity-regexp '^https://github[.]com/VulnRadar/vulnradar-extension/[.]github/workflows/release[.]yml@refs/tags/v[0-9]+[.][0-9]+[.][0-9]+$' \
  --certificate-oidc-issuer 'https://token.actions.githubusercontent.com' \
  sha256sums.txt
sha256sum --ignore-missing -c sha256sums.txt
```

Installs from the stores update themselves.

## Security

Please report vulnerabilities privately, as [SECURITY.md](SECURITY.md) describes.

## License

Copyright (C) 2026-2027 the VulnRadar authors. Licensed under the [GNU General Public License v3.0 only](LICENSE) (`GPL-3.0-only`). The VulnRadar name and logo are not covered by this license.

Both store packages carry the license and the notices in [THIRD-PARTY.md](THIRD-PARTY.md) for the MPL-2.0 (`webextension-polyfill`) and BSD-3-Clause (`lit-html`) code built into them.

VulnRadar, operated by [WSLATL LLC](https://wslatl.com) (a Missouri limited liability company, doing business as VulnRadar). Made by [RejectModders](https://github.com/RejectModders).
