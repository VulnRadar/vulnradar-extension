import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The properties of the workflows that a later edit could quietly undo: pinned
 * actions and images, a release job that is the only one able to publish or
 * sign and installs nothing, and a signing identity written the same way
 * everywhere a user reads it.
 */

const ROOT = resolve(__dirname, "..");
// The source archive for store review ships without .github.
const HAS_GITHUB = existsSync(resolve(ROOT, ".github"));
const read = (path: string) =>
  readFileSync(resolve(ROOT, path), "utf8").replace(/\r\n/g, "\n");

/** The job blocks of a workflow, by job id. */
function jobs(path: string): Map<string, string> {
  const body = read(path).split("\njobs:\n")[1]!;
  const parts = body.split(/^ {2}([a-z0-9-]+):\n/m);
  const out = new Map<string, string>();
  for (let i = 1; i < parts.length; i += 2) out.set(parts[i]!, parts[i + 1]!);
  return out;
}

/** The steps of a job block. */
const steps = (job: string) => job.split(/^ {6}- /m).slice(1);

describe.skipIf(!HAS_GITHUB)("workflows", () => {
  const files = HAS_GITHUB
    ? readdirSync(resolve(ROOT, ".github/workflows")).map(
        (name) => `.github/workflows/${name}`,
      )
    : [];

  it("pin every action to a commit, with the version beside it", () => {
    const uses = files.flatMap((file) =>
      [...read(file).matchAll(/^\s*(?:- )?uses: (.+)$/gm)].map((m) => m[1]!),
    );
    expect(uses.length).toBeGreaterThan(5);
    for (const line of uses) {
      expect(line).toMatch(/^[\w./-]+@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
    }
  });

  it("pin every tool image to a tag and a digest", () => {
    const froms = read(".github/tools/Dockerfile")
      .split("\n")
      .filter((line) => line.startsWith("FROM "));
    expect(froms.length).toBeGreaterThanOrEqual(3);
    for (const line of froms) {
      expect(line).toMatch(/:[\w.-]+@sha256:[0-9a-f]{64} AS [a-z]+$/);
    }
  });

  // Any spelling of an install, anywhere on a line, with flags before it.
  const NPM_INSTALL =
    /\bnpm\s+(?:-\S+(?:\s+[^-\s]\S*)?\s+)*(?:ci|clean-install|ic|install-clean|install|i|add)(?![\w-])/;

  it("recognise an install however it is written", () => {
    for (const line of [
      "run: npm ci",
      "cd x && npm ci --ignore-scripts",
      "npm clean-install",
      "npm --prefix tool ci",
      "npm i left-pad",
    ]) {
      expect(line).toMatch(NPM_INSTALL);
    }
    for (const line of [
      "npm audit signatures",
      "npm run build",
      "npm test",
      // Hangs if a flag can be matched in more than one way.
      `npm ${"--a ".repeat(40)}x`,
    ]) {
      expect(line).not.toMatch(NPM_INSTALL);
    }
  });

  it("install every tree through the script that refuses warnings", () => {
    let installs = 0;
    for (const file of files) {
      for (const line of read(file).split("\n")) {
        if (line.trimStart().startsWith("#")) continue;
        expect(line, file).not.toMatch(NPM_INSTALL);
        if (/\bnode .*scripts\/ci\/clean-install\.mjs/.test(line))
          installs += 1;
      }
    }
    expect(installs).toBe(5);
  });

  // An npmrc can change what npm prints and where it installs from.
  it.skipIf(!existsSync(resolve(ROOT, ".git")))("keep no npmrc", () => {
    const tracked = execFileSync("git", ["ls-files"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    expect(tracked).not.toMatch(/(^|\/)\.npmrc$/m);
  });

  it("fail a pull request on a vulnerable dependency of any severity", () => {
    expect(read(".github/workflows/ci.yml")).toContain("fail-on-severity: low");
  });

  it("install the lint tool without running its install scripts", () => {
    let installs = 0;
    for (const file of files) {
      for (const job of jobs(file).values()) {
        for (const step of steps(job)) {
          if (!step.includes("working-directory: .github/tools/web-ext"))
            continue;
          for (const line of step.match(/node .*clean-install\.mjs.*$/gm) ??
            []) {
            installs += 1;
            expect(line, file).toContain("--ignore-scripts");
          }
        }
      }
    }
    expect(installs).toBe(2);
  });

  it("give no CI job a write scope", () => {
    expect(read(".github/workflows/ci.yml")).not.toMatch(/: write$/m);
  });

  const release = HAS_GITHUB
    ? jobs(".github/workflows/release.yml")
    : new Map<string, string>();

  it("let only the release job publish or sign", () => {
    for (const [id, job] of release) {
      const writes = job.match(/^\s+[\w-]+: write$/gm) ?? [];
      expect(
        writes.map((line) => line.trim()),
        id,
      ).toEqual(id === "release" ? ["contents: write", "id-token: write"] : []);
    }
  });

  it("install no packages in the job that signs", () => {
    expect(release.get("release")).not.toMatch(
      /\bnpm (ci|install|i)\b|\bnpx\b/,
    );
  });

  it("use no Actions cache in any release job", () => {
    for (const [id, job] of release) {
      expect(job, id).toContain("cache-mode: none");
      if (job.includes("actions/setup-node@")) {
        expect(job, id).toContain("package-manager-cache: false");
      }
    }
  });

  it("sign only files that match the build job's hashes, and replace none", () => {
    const job = release.get("release")!;
    expect(job).toContain("needs.build.outputs.sums");
    // An empty or short list would publish the sums without the packages.
    expect(job).toContain('if [ "${#NAMES[@]}" -ne 4 ]; then');
    expect(job).not.toContain("--clobber");
  });

  it("release only a commit of main", () => {
    expect(release.get("gate")).toContain(
      'git merge-base --is-ancestor "$sha" origin/main',
    );
    expect(release.get("gate")).toContain('.head_branch == "main"');
  });

  // GitHub answers `commits/tags/<tag>` with an error for an annotated tag,
  // which would stop every release signed that way. The refs/ form resolves
  // both kinds to the commit.
  it("look the tag up in a form that works for annotated tags", () => {
    const job = release.get("release")!;
    expect(job).toContain('/commits/refs/tags/${TAG}"');
    expect(job).not.toContain("/commits/tags/");
  });

  // The SBOM action attaches to an existing release by default, from the job
  // whose token may only read: a re-run over a release would fail there.
  it("leave attaching files to the release job", () => {
    expect(release.get("build")).toContain("upload-release-assets: false");
  });

  it("write the signing identity the same way everywhere", () => {
    const quoted = /\^https:\/\/github\[\.\]com\/[^'"\s]+\$/g;
    const found = [
      ...read(".github/workflows/release.yml").matchAll(quoted),
      ...read("README.md").matchAll(quoted),
    ].map((m) => m[0]);
    expect(found.length).toBeGreaterThanOrEqual(3);
    expect(new Set(found).size).toBe(1);
    expect(found[0]).toContain("/VulnRadar/vulnradar-extension/");
  });
});
