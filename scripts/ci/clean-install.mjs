#!/usr/bin/env node
// `npm ci`, then `npm audit`: how CI installs a tree. Fails when the install
// prints a deprecation warning or the audit finds anything, of any severity.
//
//   node scripts/ci/clean-install.mjs [--ignore-scripts]
//
// Run it in the directory to install. A package whose warning cannot be fixed
// yet is listed in that directory's deprecation-exceptions.json as
// {package: "name@version", reason}. Only that exact version passes, and an
// entry that no longer warns fails too, so the list shrinks when the problem
// is fixed. No dependencies.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

const EXCEPTIONS = "deprecation-exceptions.json";

// A flag can silence npm or leave part of a tree out, so each one is named.
const ALLOWED_FLAGS = ["--ignore-scripts"];

/**
 * Judges an install log against the exceptions list: the warning lines that
 * fail, the listed packages that warned nowhere, and the malformed entries.
 */
export function judge(output, exceptions) {
  const listed = new Set();
  const malformed = [];
  for (const [n, e] of exceptions.entries()) {
    const ok =
      typeof e?.package === "string" &&
      /^(@[^@/\s]+\/)?[^@/\s]+@\d\S*$/.test(e.package) &&
      typeof e.reason === "string" &&
      e.reason.trim() !== "";
    if (ok) listed.add(e.package);
    else malformed.push(`entry ${n} needs a package@version and a reason`);
  }
  const used = new Set();
  // Colour codes would split the words being looked for.
  const plain = output.replace(/\u001b\[[0-9;]*m/g, "");
  const refused = plain.split(/\r?\n/).filter((line) => {
    if (!/npm warn deprecated|DeprecationWarning/i.test(line)) return false;
    const name = /npm warn deprecated (\S+?):(?: |$)/i.exec(line)?.[1];
    if (!listed.has(name)) return true;
    used.add(name);
    return false;
  });
  const stale = [...listed].filter((name) => !used.has(name));
  return { refused, stale, malformed };
}

/** Runs npm. One command string, since Windows needs a shell to find it. */
function npm(args, options) {
  return spawnSync(["npm", ...args].join(" "), { shell: true, ...options });
}

export function main(flags, run = npm) {
  const unknown = flags.filter((flag) => !ALLOWED_FLAGS.includes(flag));
  if (unknown.length > 0) {
    console.log(
      `::error::clean-install takes ${ALLOWED_FLAGS.join(", ")} only, not ${unknown.join(" ")}`,
    );
    return 1;
  }
  const exceptions = existsSync(EXCEPTIONS)
    ? JSON.parse(readFileSync(EXCEPTIONS, "utf8"))
    : [];
  // The last two come after everything else: the command line wins over an
  // npmrc or an environment variable that would hide or colour a warning.
  const install = run(["ci", ...flags, "--loglevel=warn", "--color=false"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  process.stdout.write(install.stdout ?? "");
  process.stderr.write(install.stderr ?? "");
  if (install.status !== 0) return install.status ?? 1;

  const { refused, stale, malformed } = judge(
    `${install.stdout}\n${install.stderr}`,
    exceptions,
  );
  if (refused.length > 0) {
    console.log(
      "::error::The install printed a deprecation warning. Upgrade, replace or remove the package.",
    );
  }
  for (const name of stale) {
    console.log(
      `::error::${EXCEPTIONS} lists ${name}, which no longer warns. Remove it.`,
    );
  }
  for (const problem of malformed) console.log(`::error::${problem}`);
  if (refused.length + stale.length + malformed.length > 0) return 1;

  return run(["audit", "--audit-level=info"], { stdio: "inherit" }).status ?? 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href
) {
  process.exitCode = main(process.argv.slice(2));
}
