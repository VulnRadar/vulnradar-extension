// What goes into the source archive (scripts/package-source.mjs).
//
// An allowlist, because the archive is built from the repository root, which
// also holds the git history and whatever a working copy has lying in it:
// local settings, notes, an .env. A file nobody named here stays out, and in a
// git checkout so does anything under a named directory that git does not
// track. tests/source-package.test.ts fails when a tracked top-level entry is
// in neither list.

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { join, relative } from "node:path";

/** Top-level entries a reviewer needs to read and rebuild the extension. */
export const SOURCE_ENTRIES = [
  ".gitattributes",
  ".gitignore",
  ".nvmrc",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "LICENSE",
  "README.md",
  "SECURITY.md",
  "THIRD-PARTY.md",
  "manifest",
  "package-lock.json",
  "package.json",
  "public",
  "scripts",
  "src",
  "tests",
  "tsconfig.json",
  "vite.config.ts",
  "vitest.config.ts",
];

/**
 * Tracked, and deliberately left out: the CI configuration, and the store
 * listing screenshots, half a megabyte the extension never references.
 */
export const NOT_SHIPPED = [".github", ".gitleaks.toml", "store-assets"];

/** The names from `names` that belong in the archive, in a stable order. */
export function sourceEntries(names) {
  return names.filter((name) => SOURCE_ENTRIES.includes(name)).sort();
}

/**
 * The files the archive holds, relative to `root`. In a git checkout that is
 * what git tracks under the listed entries. Without one (the unpacked archive,
 * or the export a release builds from) it is everything under them.
 */
export async function sourceFiles(root) {
  const top = await readdir(root, { withFileTypes: true });
  const names = sourceEntries(top.map((entry) => entry.name));
  if (existsSync(join(root, ".git"))) {
    return execFileSync("git", ["ls-files", "-z", "--", ...names], {
      cwd: root,
      encoding: "utf8",
    })
      .split("\0")
      .filter((path) => path && existsSync(join(root, path)))
      .sort();
  }
  const found = await Promise.all(
    names.map(async (name) => {
      if (!top.find((entry) => entry.name === name).isDirectory()) {
        return [name];
      }
      const below = await readdir(join(root, name), {
        recursive: true,
        withFileTypes: true,
      });
      return below
        .filter((entry) => entry.isFile())
        .map((entry) =>
          relative(root, join(entry.parentPath, entry.name)).replaceAll(
            "\\",
            "/",
          ),
        );
    }),
  );
  return found.flat().sort();
}
