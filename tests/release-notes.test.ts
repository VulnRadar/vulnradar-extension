import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { notesFor } from "../scripts/ci/release-notes.mjs";

/**
 * A release takes its notes from CHANGELOG.md, so the tag, package.json and the
 * changelog cannot name three different versions.
 */

const ROOT = resolve(__dirname, "..");
const read = (path: string) => readFileSync(resolve(ROOT, path), "utf8");

const LOG = `# Changelog

## [Unreleased]

## [1.2.0] - 2026-01-31

### Fixed

- A thing.

## [1.1.0] - 2026-01-01

- An older thing.
`;

describe("release notes", () => {
  it("are the body of the dated section for that version", () => {
    expect(notesFor(LOG, "1.2.0")).toBe("### Fixed\n\n- A thing.");
    expect(notesFor(LOG, "1.1.0")).toBe("- An older thing.");
  });

  it("read the same from a file with Windows line endings", () => {
    expect(notesFor(LOG.replace(/\n/g, "\r\n"), "1.1.0")).toBe(
      "- An older thing.",
    );
  });

  it("refuse a version with no section", () => {
    expect(() => notesFor(LOG, "1.3.0")).toThrow(/no section/);
    // "1.2.0" is not satisfied by "11.2.0" or "1.2.01", and a dot is a dot.
    expect(() => notesFor(LOG, "1.2")).toThrow(/no section/);
    expect(() => notesFor(LOG, "1x2x0")).toThrow(/no section/);
  });

  it("refuse a section that has no release date yet", () => {
    const undated = LOG.replace("[1.2.0] - 2026-01-31", "[1.2.0] - Unreleased");
    expect(() => notesFor(undated, "1.2.0")).toThrow(/date/);
  });

  it("refuse an empty section", () => {
    const empty = "## [2.0.0] - 2026-02-02\n\n## [1.0.0] - 2026-01-01\n\n- x\n";
    expect(() => notesFor(empty, "2.0.0")).toThrow(/empty/);
  });
});

describe("the version in this repository", () => {
  const pkg = JSON.parse(read("package.json")) as { version: string };
  const lock = JSON.parse(read("package-lock.json")) as {
    version: string;
    packages: Record<string, { version?: string }>;
  };

  it("is the same in package.json and the lockfile", () => {
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[""]?.version).toBe(pkg.version);
  });

  it("has a changelog section, dated or not", () => {
    expect(read("CHANGELOG.md")).toContain(`\n## [${pkg.version}] - `);
  });

  it("is what both manifests are built with", () => {
    for (const target of ["chrome", "firefox"]) {
      const manifest = JSON.parse(read(`manifest/${target}.json`)) as {
        version: string;
      };
      expect(manifest.version, target).toBe("__VERSION__");
    }
  });
});
