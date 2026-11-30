// Renders each page below to ../<name>.png as a 24-bit PNG. See ../README.md.
import assert from "node:assert";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { cp, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = dirname(fileURLToPath(import.meta.url));
const OUT = dirname(SRC);
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const work = await mkdtemp(join(tmpdir(), "store-assets-"));
const site = join(work, "site");
await cp(join(OUT, "..", "dist-chrome"), site, { recursive: true });
await cp(SRC, site, { recursive: true });
for (const name of ["popup.html", "options.html"]) {
  const file = join(site, name);
  const html = await readFile(file, "utf8");
  await writeFile(file, html.replace("<head>", '<head><script src="/stub.js"></script>'));
}

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };
const server = createServer(async (req, res) => {
  try {
    // URL parsing has already collapsed any "..", so the path stays inside site.
    const path = new URL(req.url, "http://x").pathname;
    const body = await readFile(join(site, path));
    res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));

const IMAGES = [
  ...[1, 2, 3, 4, 5].map((n) => [`store_${n}`, 1280, 800]),
  ["promo_small", 440, 280],
  ["promo_marquee", 1400, 560],
];

try {
  for (const [name, width, height] of IMAGES) {
    const file = join(OUT, `${name}.png`);
    await rm(file, { force: true });
    spawn(
      EDGE,
      [
        "--headless=new",
        `--user-data-dir=${await mkdtemp(join(work, "profile-"))}`,
        "--no-first-run",
        "--disable-sync",
        "--disable-extensions",
        "--disable-features=msImplicitSignin,msEdgeSigninWithBrowser",
        "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
        "--force-color-profile=srgb",
        "--force-device-scale-factor=1",
        "--blink-settings=preferredColorScheme=0",
        "--hide-scrollbars",
        `--window-size=${width},${height}`,
        "--virtual-time-budget=4000",
        `--screenshot=${file}`,
        `http://127.0.0.1:${server.address().port}/${name}.html`,
      ],
      { stdio: "ignore" },
    );
    // Edge relaunches itself, so wait for the file rather than the process.
    let size = 0;
    for (let i = 0; ; i++) {
      assert(i < 100, `no screenshot for ${name}`);
      await new Promise((r) => setTimeout(r, 300));
      const now = (await stat(file).catch(() => ({ size: 0 }))).size;
      if (now && now === size) break;
      size = now;
    }
    const png = await readFile(file);
    // IHDR: width, height, bit depth, colour type 2 (RGB, no alpha).
    const got = [png.readUInt32BE(16), png.readUInt32BE(20), png[24], png[25]];
    assert.deepStrictEqual(got, [width, height, 8, 2], `${name}: ${got}`);
    console.log(`${name}.png ${width}x${height} 24-bit RGB`);
  }
} finally {
  server.close();
  // Edge can hold its profile for a moment after the screenshot is written.
  await rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => console.warn(`left behind: ${work}`));
}
