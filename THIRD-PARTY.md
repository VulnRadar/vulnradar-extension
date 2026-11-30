# Third-party notices

The VulnRadar browser extension is licensed under the GNU General Public
License v3.0 only (GPL-3.0-only). The full text is in the `LICENSE` file shipped alongside this
one, both inside the packaged extension and in the source tree.

Every install also includes the third-party work listed below: two runtime
libraries and the bundler's helper code, inlined into the shipped bundles
(`background.js`, `content.js`, `popup.js`, `options.js`, `welcome.js` and the
files they share), and an icon drawing used in the extension's icon files. Any
change made to one is noted in its section. Each keeps its own license.

## webextension-polyfill 0.12.0

- License: Mozilla Public License 2.0 (MPL-2.0)
- Copyright: Mozilla Foundation and contributors
- Source: https://github.com/mozilla/webextension-polyfill
- License text: https://mozilla.org/MPL/2.0/

Per MPL-2.0 section 3.2, the source of the covered files is available at the
repository above, and at https://www.npmjs.com/package/webextension-polyfill
for this exact version. No modifications were made to it.

## lit-html 3.3.3

- License: BSD 3-Clause
- Copyright: Google LLC
- Source: https://github.com/lit/lit/tree/main/packages/lit-html

Changed while building: its templates are parsed with DOMParser instead of
being assigned to innerHTML. The change is in scripts/lit-template-parser.mjs.

```text
BSD 3-Clause License

Copyright (c) 2017 Google LLC. All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Lucide radar icon (modified)

The extension's icon (`favicon.svg` and the PNG files in `icons/`) is built on
the "radar" icon from Lucide: https://lucide.dev/icons/radar

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

## Rolldown runtime helpers

The bundler used by the build (https://github.com/rolldown/rolldown) adds a few
small helper functions to the bundles so the libraries above can be loaded.

```text
MIT License

Copyright (c) 2024-present VoidZero Inc. & Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Everything else

Every other package in `package.json` is a build-time, test or type-only
dependency (Vite, TypeScript, Prettier, Vitest, sharp, archiver, the
`@types/*` packages). None of them contribute code to the shipped extension,
so they are not distributed and are not listed here.

The extension's own source is at
https://github.com/VulnRadar/vulnradar-extension, and the AMO submission
includes a source archive built by `scripts/package-source.mjs`.
