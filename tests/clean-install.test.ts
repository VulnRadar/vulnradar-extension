import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { judge, main } from "../scripts/ci/clean-install.mjs";

/**
 * scripts/ci/clean-install.mjs is how CI installs: a deprecation warning in the
 * install log fails the run, unless the tree lists that exact package with a
 * reason, and a listed package that no longer warns fails it too.
 */

const ESLINT =
  "npm warn deprecated eslint@9.39.4: This version is no longer supported.";
const entry = (name: string) => ({ package: name, reason: "r" });

describe("an install log", () => {
  it("is refused for a deprecation warning, from npm or from Node", () => {
    const log = [
      ESLINT,
      "added 329 packages in 42s",
      "(node:7) [DEP0040] DeprecationWarning: The `punycode` module is deprecated.",
    ].join("\r\n");
    expect(judge(log, []).refused).toHaveLength(2);
  });

  it("passes when clean, whatever a package is called", () => {
    const log = [
      "npm warn EBADENGINE Unsupported engine",
      "added 1 package: deprecated-react-native-prop-types",
      "found 0 vulnerabilities",
    ].join("\n");
    expect(judge(log, [])).toEqual({ refused: [], stale: [], malformed: [] });
  });

  it("passes a warning for exactly the package and version listed", () => {
    const result = judge(ESLINT, [entry("eslint@9.39.4")]);
    expect(result).toEqual({ refused: [], stale: [], malformed: [] });
  });

  it("does not let one entry cover another version or another package", () => {
    const log = [
      ESLINT,
      "npm warn deprecated eslint@9.39.5: old",
      "npm warn deprecated @scope/eslint@9.39.4: old",
    ].join("\n");
    expect(judge(log, [entry("eslint@9.39.4")]).refused).toHaveLength(2);
  });

  it("is refused when a listed package no longer warns", () => {
    expect(judge("added 1 package", [entry("eslint@9.39.4")]).stale).toEqual([
      "eslint@9.39.4",
    ]);
  });

  it("is refused for an entry without a version or a reason", () => {
    const result = judge("", [
      { package: "eslint", reason: "r" },
      { package: "eslint@9.39.4", reason: " " },
    ]);
    expect(result.malformed).toHaveLength(2);
  });
});

describe("the install run", () => {
  // main() echoes the log it judged; keep the pretend warnings out of CI logs.
  beforeEach(() => {
    vi.spyOn(process.stdout, "write").mockReturnValue(true);
    vi.spyOn(process.stderr, "write").mockReturnValue(true);
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  type Result = { status: number | null; stdout?: string; stderr?: string };
  const OK: Result = { status: 0, stdout: "added 1 package", stderr: "" };

  /** An npm that answers from the table and records what it was asked. */
  function fake(ci: Result, audit: Result = OK) {
    const calls: string[][] = [];
    const run = (args: string[]) => {
      calls.push(args);
      return args[0] === "ci" ? ci : audit;
    };
    return { calls, run };
  }

  it("installs, then audits at every severity", () => {
    const npm = fake(OK);
    expect(main(["--ignore-scripts"], npm.run)).toBe(0);
    // The log level and colour come last, so no npmrc, environment variable or
    // flag can hide a warning or dress it so it is not recognised.
    expect(npm.calls).toEqual([
      ["ci", "--ignore-scripts", "--loglevel=warn", "--color=false"],
      ["audit", "--audit-level=info"],
    ]);
  });

  it.each([["--silent"], ["--loglevel=error"], ["--omit=dev"]])(
    "runs nothing for the flag %s",
    (flag) => {
      const npm = fake(OK);
      expect(main([flag], npm.run)).toBe(1);
      expect(npm.calls).toEqual([]);
    },
  );

  it("fails with a failed install, and does not audit it", () => {
    for (const status of [1, null]) {
      const npm = fake({ status });
      expect(main([], npm.run), String(status)).not.toBe(0);
      expect(npm.calls).toHaveLength(1);
    }
  });

  it("fails with a failed or interrupted audit", () => {
    for (const status of [1, null]) {
      expect(main([], fake(OK, { status }).run), String(status)).not.toBe(0);
    }
  });

  it("fails on a warning written to either stream, coloured or not", () => {
    const warning =
      "\u001b[33mnpm\u001b[39m \u001b[33mwarn\u001b[39m deprecated left-pad@1.0.0: old";
    for (const result of [
      { status: 0, stderr: warning },
      { status: 0, stdout: "npm warn deprecated left-pad@1.0.0: old" },
    ]) {
      const npm = fake(result);
      expect(main([], npm.run)).toBe(1);
      expect(npm.calls).toHaveLength(1);
    }
  });
});

// The source archive for store review ships without .github.
const LISTED = resolve(
  __dirname,
  "../.github/tools/web-ext/deprecation-exceptions.json",
);

describe.skipIf(!existsSync(LISTED))("the lint tool's exceptions", () => {
  it("are well formed, and only the linter's own ESLint", () => {
    const entries = JSON.parse(readFileSync(LISTED, "utf8")) as {
      package: string;
    }[];
    expect(judge("", entries).malformed).toEqual([]);
    // Anything added here is a package CI stops warning about: a new entry
    // has to be a decision, made in this test as well.
    expect(entries.map((e) => e.package)).toEqual(["eslint@9.39.4"]);
  });

  it("is the only tree that lists any", () => {
    expect(
      existsSync(resolve(__dirname, "../deprecation-exceptions.json")),
    ).toBe(false);
  });
});
