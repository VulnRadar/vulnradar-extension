# Changelog

All notable changes to the VulnRadar browser extension. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- Closing the save dialog of a report export no longer shows an error.

## [0.3.2] - 2026-12-30

### Fixed

- Exporting a report (PDF, SARIF, Markdown or JSON) works in Firefox again. It failed with "Type error for parameter options" because Firefox does not accept the kind of address the report was handed over with.
- The export buttons no longer stay disabled for up to five minutes when the file was saved very quickly.

## [0.3.1] - 2026-12-24

### Fixed

- In Firefox, the site alert card showed up unstyled at the bottom of the page on sites whose security policy blocks inline styles. It now appears in the corner you chose, top right by default, on those sites too.

## [0.3.0] - 2026-12-24

Needs a VulnRadar server on 4.0 or later (vulnradar.dev is).

### Added

- A one-time agreement before the extension sends any page address: only scan sites you own or have permission to test, the responsibility is yours, and you accept the Terms, Privacy Policy and Acceptable Use Policy. The welcome page, popup and Options ask until you agree. After an update the welcome page opens if you have not agreed yet, and scans and Site Alerts wait until you do.
- Links to those three policies in the popup, Options and the welcome page. The agreement links the sentences on permission, responsibility and liability to the Acceptable Use Policy and Terms sections that explain them.
- The popup, Options and the welcome page say that VulnRadar is operated by WSLATL LLC, and so do the README and security policy. A build for your own instance leaves the line out.

### Changed

- The extension talks to API v4 instead of v3, which VulnRadar retires about six months after 4.0. Scans, history, the key check, Site Alerts lookups and report downloads use the v4 addresses. A server older than 4.0 no longer works with this version, so a build for your own instance needs it on 4.0 or later.
- The daily scan count in the popup comes from the scan's own quota, where an unlimited plan has no limit, so it no longer depends on the response headers, which now describe the key's request budget.
- Plan names follow the new plans (Free, Pro, Team and Business).
- Saved scan results, history and Site Alerts lookups are cleared once on the update, because their shape changed. Settings, mute lists and the key stay.
- Scans you start no longer send the part of an address after # or a user name and password in it, and the record of a running or just finished scan kept on the device no longer holds them either.
- A page whose address holds a secret in its path (a password-reset or magic link) is looked up by its host only, and auto-scan skips it.
- The auto-scan whitelist matches a host name such as staging.example.com against the site and its subdomains, not against any address that contains it.
- A build for a self-hosted instance accepts http only for local addresses, so the API key does not travel unencrypted.
- The extension no longer runs in private windows, so nothing from them is stored on the device.
- The on-page card's "Turn off" button is now "Alert settings" and opens the Site Alerts settings. A page can lay a decoy over a button in its own document, so a click there can no longer switch anything off.
- The script that runs in web pages no longer reads the extension's storage, where the API key is kept, and where the browser supports it (Chrome does) it is locked out of it. The corner for the card now comes with each message from the background. The "Scanning" badge moved into a closed shadow root, so a page cannot read it or plant a lookalike.
- Refreshed the popup, settings, welcome page and site alert card, and fixed centred settings headings, wrapped popup footer buttons and a left-pinned full-tab view.
- Colours follow the website's current theme: the light theme's medium, low and info severity colours are darker, the dark theme's critical is now a lighter pink-red so it stands apart from high, its high, low and info colours and the success and warning colours are slightly different, and the light theme's link and focus colour is a little darker. Every pair still clears its contrast floor in both themes.
- The Terms, Privacy and Acceptable use links in the popup, Options and welcome page are 24 pixels tall, so they are easier to hit.

### Fixed

- The result card said "1 findings" for a single finding.
- The packaged notices now include the full licence texts for lit-html, the Lucide radar icon the extension's icon is built on, and the bundler's helper code.
- Signing out, or a key the server rejects, now also removes the scan history, results and Site Alerts lookups stored on this device. A key for a different account no longer inherits the first account's data, and a scan that finishes after you sign out is not saved.

## [0.2.5] - 2026-11-29

### Changed

- The packages no longer assign innerHTML, which Mozilla's add-on checker warned about. The assignment was inside the bundled lit-html library, whose templates are now parsed another way. Nothing looks or behaves differently.

### Publishing

- Upload the Chrome and Firefox packages to the stores by hand, and give Firefox the source package.
- To roll back, release the earlier code again under a higher version number.

## [0.2.4] - 2026-11-29

### Changed

- Auto-scan skips the sites of the major search engines, every page on their domains included, so it no longer sends searches made there. A scan you start yourself still sends the address as it is.
- Firefox now declares everything the extension sends: besides browsing activity, your API key (authentication information), the address of a link you scan from the right-click menu (website content) and, when you scan a search results page yourself, what you searched for (search terms). Firefox asks you to accept this when it updates.

### Publishing

- Upload the Chrome and Firefox packages to the stores by hand, and give Firefox the source package.
- To roll back, release the earlier code again under a higher version number.

## [0.2.3] - 2026-11-29

Includes the changes made as 0.2.2, which was not released.

### Security

- Scans started from the extension are private. They used to follow the account's default, which publishes a scan's findings on the site's public page, automatic scans included. They no longer count toward Site Alerts or that page.
- Site Alerts sends only the hostname and the address without its query string or fragment, and nothing at all for private windows, local names or IP addresses. It used to send each tab's full address, which can carry a password reset or sign-in link.
- The background accepts a message only from the extension's own pages or content script, and only in the shape it expects. The buttons on the page card answer real clicks only, so a page's script cannot press them.
- Auto-scan drops the fragment, skips private addresses and any address naming a token, key, session, code or similar in its query (including `apikey`, `sessionid` and `jwt`), never runs active probing or the port sweep, and waits per site between scans.
- Extension pages have an explicit content security policy that allows connections to the API host only.

### Changed

- The content script runs on `http` and `https` pages only, not every URL.
- Chrome 120 or newer is required.
- Network failures are explained in plain words, and pages that cannot be scanned no longer offer a Scan button.
- Options and the privacy text say that Site Alerts is on by default and what it sends.
- The project moved from [VulnRadar/vulnradar.dev](https://github.com/VulnRadar/vulnradar.dev) to its own repository. The source package for store review holds the extension's source files only.

### Fixed

- A refusal that is not about the key, such as new terms waiting to be accepted, no longer deletes the saved API key. The popup and Options ask you to accept the new terms, with a link.
- A scan offered on the page card stays usable for a day.
- Cached results for pages with `@` in the path are no longer deleted, and a new profile records its storage version.

### Publishing

- Upload the Chrome and Firefox packages to the stores by hand, and give Firefox the source package.
- To roll back, release the earlier code again under a higher version number.

## [0.2.1] - 2026-09-07

### Fixed

- Exporting a report did not work in any Chrome build.
- Opening the popup could spend a daily scan.

## [0.2.0] - 2026-09-04

Earlier history is in [VulnRadar/vulnradar.dev](https://github.com/VulnRadar/vulnradar.dev).
