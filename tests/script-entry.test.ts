import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, symlinkSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, describe, expect, it } from "vitest";

/**
 * The CI scripts decide whether a run passes. Each does its work only when it
 * is the script being run, and a check for that which misses a symlinked path
 * exits 0 having checked nothing.
 */

const dir = mkdtempSync(join(tmpdir(), "vr-entry-"));
const linked = join(dir, "ci");
// A junction on Windows, which needs no special rights; a symlink elsewhere.
symlinkSync(resolve(__dirname, "../scripts/ci"), linked, "junction");
afterAll(() => {
  // The link goes first, on its own: what it points at is the real folder.
  unlinkSync(linked);
  rmSync(dir, { recursive: true, force: true });
});

describe("a CI script run through a symlinked path", () => {
  it.each([
    ["release-notes.mjs", ["9.9.9", join(dir, "missing.md")]],
    ["web-ext-lint-report.mjs", [join(dir, "no.json"), join(dir, "no.json")]],
    ["clean-install.mjs", ["--not-a-flag"]],
  ])(
    "still runs, and fails on bad input: %s",
    (script, args) => {
      const run = spawnSync(process.execPath, [join(linked, script), ...args], {
        cwd: dir,
        encoding: "utf8",
      });
      expect(run.status, `${run.stdout}${run.stderr}`).toBe(1);
    },
    30_000,
  );
});
