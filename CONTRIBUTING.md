# Contributing

## Setup

You need Node.js 22.12 or newer; CI uses the version in `.nvmrc`.

```bash
npm ci
npm run build
```

[Building from source](README.md#building-from-source) shows how to load a build into a browser. `npm run dev` rebuilds the popup, options and welcome pages on change; the background and content scripts need `npm run build:chrome` or `npm run build:firefox`.

## Checks

```bash
npm run typecheck              # tsc --noEmit
npm run format:check           # prettier over src/
npm run build                  # both targets, zips and the source package
npm test                       # vitest
node scripts/verify-dist.mjs   # what the built manifests ask for
```

CI runs all of these on every pull request and daily, lints the Firefox build with `web-ext` (its own package under `.github/tools/web-ext`), rebuilds from the source package alone, checks the workflows and scans for secrets.

CI installs with `node scripts/ci/clean-install.mjs`, which fails on any `npm audit` finding and on any deprecation warning. Fix one by upgrading, replacing or overriding the package, with a version at least three days old. This holds for the lint tool too, so an advisory with no fixed version stops pull requests and releases until the package is replaced. The one exception, ESLint 9 inside the lint tool, is listed with its reason in `.github/tools/web-ext/deprecation-exceptions.json`; the install fails once it no longer applies.

## How it is put together

The extension is Manifest V3, in TypeScript, with `lit-html` for its pages and `webextension-polyfill` for one browser API in Chrome and Firefox.

| Part           | Where                                           | What it does                                                                                                         |
| -------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Background     | `src/background/`                               | Chrome's service worker, Firefox's background script. Routes every message, runs auto-scan, alarms and notifications |
| Content script | `src/content/`                                  | Runs on web pages and draws the site card inside a closed shadow root                                                |
| Pages          | `src/popup/`, `src/options/`, `src/onboarding/` | Popup, options and welcome. They read and write settings and the key through `src/lib/`                              |
| Shared         | `src/lib/`                                      | API client, storage, types and the rules below                                                                       |
| Manifests      | `manifest/`                                     | One per browser, and `permissions.allowlist.json`                                                                    |
| Build          | `scripts/`                                      | Build, packaging and checks                                                                                          |
| Tests          | `tests/`                                        | vitest. Modules that reach `browser.*` use the fake in `_polyfill-fake.ts`                                           |

`background.js` and `content.js` are built as self-contained classic scripts, and the pages as modules; `vite.config.ts` explains why. `src/tokens.css` is generated from `src/lib/tokens.json` on every build. The icons are committed; `npm run icons` regenerates them from `public/favicon.svg`.

Three files hold the security rules, and a change to any of them needs a test:

- `src/lib/message-guard.ts`: who may send the background which message. A web page must not be able to make the extension act.
- `src/lib/lookup-url.ts`: what may leave the browser without a click.
- `src/lib/api.ts`: the only place requests are made with the API key.

A new permission, host or content script match needs `manifest/permissions.allowlist.json` and the table in the README changed in the same pull request. A change to what is sent needs [What leaves the browser](README.md#what-leaves-the-browser) changed with it.

### Values copied from the app

The extension cannot import from [VulnRadar/vulnradar.dev](https://github.com/VulnRadar/vulnradar.dev), so it keeps copies of the scanner categories and their defaults (`lib/categories.ts`), the plan names (`lib/plans.ts`), the free plan's daily scans on the welcome page, the severity order (`lib/types.ts`), the scan-target classifier (`lib/scan-target.ts`) and the severity colours (`lib/tokens.json`). Nothing compares them automatically, so change a copy together with its original.

## Pull requests

Branch from `main` as `type/short-topic`, use [Conventional Commits](https://www.conventionalcommits.org/) with signed commits, and describe what changed, why and how you tested it. Note a change users would notice in `CHANGELOG.md`, under the unreleased version, or under `## [Unreleased]` if there is none.

## Releasing

1. In one pull request: set the version with `npm version X.Y.Z --no-git-tag-version`, give its section in `CHANGELOG.md` the release date (`## [X.Y.Z] - YYYY-MM-DD`), and update the versions in `THIRD-PARTY.md` if they moved. Both manifests take the version from `package.json`. The section becomes the release notes word for word, so it also carries any publishing or rollback step particular to that version.
2. After it is merged, tag that commit of `main` as `vX.Y.Z` and push the tag.

The release workflow waits for a green CI run on the commit, builds the store packages and the source package, lints the Firefox build and publishes a GitHub Release with an SBOM and a signed `sha256sums.txt`. It refuses a tag that is not on `main`, is lower than an earlier one, or does not match `package.json` and the changelog. It never replaces a published file: if a run stops after creating the release, delete that unfinished release by hand and run the workflow again.

### Publishing to the stores

Upload the files from the GitHub Release, not from a local build.

- **Chrome Web Store:** upload `vulnradar-chrome-vX.Y.Z.zip` in the [developer dashboard](https://chrome.google.com/webstore/devconsole/).
- **Firefox Add-ons:** upload `vulnradar-firefox-vX.Y.Z.zip` at [addons.mozilla.org](https://addons.mozilla.org/developers/addon/submit/), with `vulnradar-extension-vX.Y.Z-source.zip` as the source.

Each store reviews the version before users get it.

### Rolling back

Installed copies only update to a higher version. To undo a bad release, revert the change on `main`, release it as the next version and upload that to both stores. Leave the earlier GitHub Release in place and say in its notes that it was withdrawn.
