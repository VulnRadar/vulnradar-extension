import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { patchLitHtml } from "../scripts/lit-template-parser.mjs";

/**
 * The build changes two places in lit-html so its templates are parsed with
 * DOMParser, not assigned to innerHTML, which Mozilla's linter reports. A
 * version of lit-html that the change no longer fits must fail the build.
 */

const lit = readFileSync(
  resolve(__dirname, "../node_modules/lit-html/lit-html.js"),
  "utf8",
);

describe("the build's change to lit-html", () => {
  const patched = patchLitHtml(lit);

  it("leaves no innerHTML in it", () => {
    expect(lit).toContain("innerHTML");
    expect(patched).not.toContain("innerHTML");
  });

  it("parses the template, wrapped so table rows and the like survive", () => {
    expect(patched).toContain('parseFromString(t,"text/html")');
    // Wrapped before the Trusted Types policy sees it, so the value stays one
    // the page's policy made.
    expect(patched).toContain('"<template>"+i+"</template>"');
  });

  it("is refused when the code it changes is not there", () => {
    expect(() => patchLitHtml("export const html = 1;")).toThrow(/lit-html/);
    expect(() => patchLitHtml(patched)).toThrow(/lit-html/);
  });
});
