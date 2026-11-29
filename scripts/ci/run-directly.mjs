// Whether a module is the script node was asked to run.
//
// Node resolves symlinks in a module's own address but not in argv[1], so the
// path is resolved before the two are compared. A script that gets this wrong
// does nothing and exits 0, which reads as a check that passed.

import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** True when `moduleUrl` (a module's `import.meta.url`) is the run script. */
export function runDirectly(moduleUrl) {
  return (
    Boolean(process.argv[1]) &&
    moduleUrl === pathToFileURL(realpathSync(process.argv[1])).href
  );
}
