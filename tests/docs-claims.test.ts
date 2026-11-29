import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import { SNOOZE_DURATION_MS, VULNRADAR } from "../src/lib/constants";
import { NON_PUBLIC_SUFFIXES } from "../src/lib/lookup-url";
import { DEFAULT_SETTINGS } from "../src/lib/types";

/**
 * The README and the extension's own copy state numbers and promises about
 * what the extension does: how often a site is looked up, how often auto-scan
 * may fire, what leaves the browser. The numbers live in code; the prose is
 * written by hand, and a privacy or behaviour statement is the last place a
 * stale figure belongs.
 *
 * The docs page and the privacy policy on vulnradar.dev make the same claims.
 * They live in VulnRadar/vulnradar.dev and are not checked from here.
 */

const ROOT = resolve(__dirname, "..");
const text = (path: string) =>
  readFileSync(resolve(ROOT, path), "utf8").replace(/\s+/g, " ");

const README = text("README.md");
const OPTIONS = text("src/options/options.ts");
const WELCOME = text("src/onboarding/welcome.ts");

function numberAfter(source: string, pattern: RegExp): number {
  const m = pattern.exec(source);
  expect(m, `${pattern} not found`).toBeTruthy();
  return Number(m![1]);
}

describe("the README states the extension's real numbers", () => {
  it("states the lookup interval from the throttle constant", () => {
    expect(
      numberAfter(README, /at most once every (\d+) seconds per site/),
    ).toBe(VULNRADAR.reputationThrottleMs / 1000);
  });

  it("states the auto-scan cooldown default", () => {
    expect(numberAfter(README, /\((\d+) hours unless you change it\)/)).toBe(
      DEFAULT_SETTINGS.autoScanHostCooldownHours,
    );
  });

  it("lists every private suffix the extension skips", () => {
    // The README writes them as code spans, with the leading dot.
    for (const suffix of NON_PUBLIC_SUFFIXES) {
      expect(README.includes(`\`${suffix}\``), `README: ${suffix}`).toBe(true);
    }
  });
});

describe("the extension's own copy matches its defaults", () => {
  it("says Site Alerts is on by default, and it is", () => {
    expect(DEFAULT_SETTINGS.showScanResults).toBe(true);
    expect(DEFAULT_SETTINGS.showScanPrompts).toBe(true);
    expect(WELCOME).toContain("Site Alerts is on by default");
    expect(OPTIONS).toMatch(
      /Site Alerts<\/strong>, on unless you turn them off/,
    );
  });

  it("describes the Site Alerts lookup as origin and path, never the query", () => {
    for (const [name, source] of [
      ["welcome", WELCOME],
      ["options", OPTIONS],
      ["README", README],
    ] as const) {
      expect(source, name).toMatch(/without (?:its|the) query string/);
      expect(source, name).not.toMatch(/full URL|full page URL/i);
    }
  });

  it("has auto-scan off by default, as the copy says", () => {
    expect(DEFAULT_SETTINGS.autoScan).toBe("off");
    expect(README).toMatch(/Auto-scan\*\* \(off by default\)/);
  });

  it("snoozes for as long as the card's Snooze 24h button says", () => {
    expect(SNOOZE_DURATION_MS).toBe(24 * 60 * 60 * 1000);
  });
});
