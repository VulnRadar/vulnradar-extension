import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

import {
  NOT_SHIPPED,
  SOURCE_ENTRIES,
  sourceEntries,
  sourceFiles,
} from "../scripts/source-files.mjs";

const scratched: string[] = [];
function scratch(): string {
  const dir = mkdtempSync(join(tmpdir(), "vr-source-"));
  scratched.push(dir);
  return dir;
}
function put(dir: string, path: string): void {
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), "x");
}
afterAll(() => {
  for (const dir of scratched) rmSync(dir, { recursive: true, force: true });
});

/**
 * The source archive goes to a store reviewer and is attached to the public
 * release. It is built from the repository root, which also holds .git and
 * whatever a working copy has lying in it, so the script names what it packs
 * instead of naming what it skips: a file nobody listed stays out.
 */

const ROOT = resolve(__dirname, "..");

describe("what the source archive packs", () => {
  it("leaves out history, installs, builds and anything not listed", () => {
    expect(
      sourceEntries([
        ".git",
        ".github",
        ".env",
        ".env.local",
        "node_modules",
        "dist-chrome",
        "notes.txt",
        "store-assets",
        "vulnradar-chrome-v0.0.0.zip",
        "src",
        "package.json",
      ]),
    ).toEqual(["package.json", "src"]);
  });

  it("names only entries that exist", () => {
    for (const name of SOURCE_ENTRIES) {
      expect(existsSync(resolve(ROOT, name)), name).toBe(true);
    }
  });

  // Starting git can take longer than the default timeout on a busy machine.
  const GIT_TIMEOUT = 30_000;

  it(
    "packs only tracked files from a checkout, also inside a listed directory",
    { timeout: GIT_TIMEOUT },
    async () => {
      const dir = scratch();
      execFileSync("git", ["init", "--quiet"], { cwd: dir });
      put(dir, "package.json");
      put(dir, "src/lib/a.ts");
      put(dir, "src/.env");
      put(dir, "tests/notes.txt");
      put(dir, "other.txt");
      execFileSync(
        "git",
        ["add", "--", "package.json", "src/lib/a.ts", "other.txt"],
        { cwd: dir },
      );
      expect(await sourceFiles(dir)).toEqual(["package.json", "src/lib/a.ts"]);
    },
  );

  it("walks the listed entries where there is no checkout, as in the archive itself", async () => {
    const dir = scratch();
    put(dir, "package.json");
    put(dir, "src/lib/a.ts");
    put(dir, "node_modules/x/index.js");
    put(dir, ".env");
    expect(await sourceFiles(dir)).toEqual(["package.json", "src/lib/a.ts"]);
  });

  // The archive itself is built and tested without a checkout.
  it.skipIf(!existsSync(resolve(ROOT, ".git")))(
    "accounts for every tracked top-level entry, as shipped or not",
    () => {
      // A new directory that the build needs would otherwise be missing from the
      // archive without anything failing here.
      const tracked = execFileSync("git", ["ls-files", "-z"], {
        cwd: ROOT,
        encoding: "utf8",
      })
        .split("\0")
        .filter(Boolean)
        .map((path) => path.split("/")[0]!);
      const unaccounted = [...new Set(tracked)].filter(
        (name) => !SOURCE_ENTRIES.includes(name) && !NOT_SHIPPED.includes(name),
      );
      expect(unaccounted).toEqual([]);
    },
  );
});
