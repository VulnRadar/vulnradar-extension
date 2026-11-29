import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Two trees CI installs. `npm ci` for the extension keeps its install scripts
 * (native packages need them), so this reviewed list is the control. The
 * web-ext tool is installed with --ignore-scripts by every workflow, and its
 * lockfile is held to the same rule, so a package in it that starts to need an
 * install script fails here rather than installing without one.
 */

const ROOT = resolve(__dirname, "..");

function withScripts(path: string): string[] {
  const lock = JSON.parse(readFileSync(resolve(ROOT, path), "utf8")) as {
    packages: Record<string, { hasInstallScript?: boolean }>;
  };
  return Object.entries(lock.packages)
    .filter(([, entry]) => entry.hasInstallScript)
    .map(([location]) => location)
    .sort();
}

describe("the lockfiles' install scripts", () => {
  it("are only fsevents for the extension, a macOS-only package never installed on Linux", () => {
    expect(withScripts("package-lock.json")).toEqual(["node_modules/fsevents"]);
  });

  // The source archive for store review ships without .github.
  it.skipIf(!existsSync(resolve(ROOT, ".github")))(
    "are none for the web-ext tool",
    () => {
      expect(withScripts(".github/tools/web-ext/package-lock.json")).toEqual(
        [],
      );
    },
  );
});
