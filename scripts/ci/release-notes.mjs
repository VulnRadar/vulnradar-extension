#!/usr/bin/env node
// Prints the CHANGELOG.md section a release's notes are taken from.
//
//   node scripts/ci/release-notes.mjs <version> [changelog]
//
// Fails when the version has no section, the section has no release date, or it
// says nothing, so a tag cannot be released with a changelog that does not
// know about it. No dependencies.

import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** The text under `## [version] - YYYY-MM-DD`, up to the next version. */
export function notesFor(changelog, version) {
  const lines = changelog.replace(/\r\n/g, "\n").split("\n");
  const prefix = `## [${version}] - `;
  const start = lines.findIndex((line) => line.startsWith(prefix));
  if (start === -1) {
    throw new Error(`CHANGELOG.md has no section for ${version}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lines[start].slice(prefix.length).trim())) {
    throw new Error(
      `the CHANGELOG.md section for ${version} needs a release date (YYYY-MM-DD)`,
    );
  }
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  const notes = rest
    .slice(0, end === -1 ? rest.length : end)
    .join("\n")
    .trim();
  if (!notes) {
    throw new Error(`the CHANGELOG.md section for ${version} is empty`);
  }
  return notes;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [version, file = "CHANGELOG.md"] = process.argv.slice(2);
  try {
    if (!version) throw new Error("usage: release-notes.mjs <version> [file]");
    console.log(notesFor(readFileSync(file, "utf8"), version));
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
