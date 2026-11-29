import { describe, it, expect } from "vitest";

import { isValidUrlPattern, matchesUrlPattern } from "../src/lib/url-patterns";
import { classifyScanTarget } from "../src/lib/scan-target";
import {
  isScanInProgressStale,
  scanInProgressTimeLeftMs,
} from "../src/lib/scan-lifecycle";
import { VULNRADAR } from "../src/lib/constants";
import { SEVERITY_SOLID } from "../src/lib/tokens";
import extensionTokens from "../src/lib/tokens.json";
import { CATEGORIES } from "../src/lib/categories";
import { DEFAULT_SETTINGS, SEVERITY_RANK } from "../src/lib/types";

/**
 * Pure modules where a regression is expensive and invisible: a wrong URL
 * pattern silences the site-alert card on the wrong host, and a stale scan
 * record bricks the popup.
 *
 * Several of these values are copies of ones the server owns (the scanner
 * categories, the plan names, the severity ramp, the scan-target classifier).
 * The server lives in VulnRadar/vulnradar.dev, so nothing here can compare
 * against it: change a copy only together with the original.
 */

describe("extension url-patterns", () => {
  it("accepts the three documented shapes", () => {
    for (const pattern of [
      "https://example.com",
      "https://example.com/",
      "https://example.com/*",
      "https://*.example.com",
      "https://*.example.com/*",
      "http://localhost:3000",
    ]) {
      expect(isValidUrlPattern(pattern), pattern).toBe(true);
    }
  });

  it("rejects anything else, so the settings UI cannot store a pattern it will not honour", () => {
    for (const pattern of [
      "example.com",
      "https://ex*ample.com",
      "https://example.com/foo/*",
      "https://example.com/*/bar",
      "ftp://example.com",
      "",
    ]) {
      expect(isValidUrlPattern(pattern), pattern).toBe(false);
    }
  });

  it("matches an exact origin without leaking to a sibling host", () => {
    expect(
      matchesUrlPattern("https://example.com/a/b", "https://example.com"),
    ).toBe(true);
    // The dangerous direction: a mute for example.com must not silence
    // notexample.com or an attacker-controlled example.com.evil.test.
    expect(
      matchesUrlPattern("https://notexample.com/", "https://example.com"),
    ).toBe(false);
    expect(
      matchesUrlPattern(
        "https://example.com.evil.test/",
        "https://example.com",
      ),
    ).toBe(false);
    // Scheme is part of the pattern.
    expect(
      matchesUrlPattern("http://example.com/", "https://example.com"),
    ).toBe(false);
  });

  it("matches a wildcard subdomain and the bare domain, but not a suffix collision", () => {
    expect(
      matchesUrlPattern("https://api.example.com/x", "https://*.example.com"),
    ).toBe(true);
    expect(
      matchesUrlPattern("https://example.com/x", "https://*.example.com"),
    ).toBe(true);
    expect(
      matchesUrlPattern("https://evilexample.com/x", "https://*.example.com"),
    ).toBe(false);
  });
});

describe("extension scan-target classification", () => {
  // What the app's classifier answered for the same addresses when the two
  // lived in one repository.
  it.each([
    ["https://example.com", true],
    ["https://example.com/search", true],
    ["https://blog.example.com/posts/1", true],
    ["https://www.google.com/search?q=vulnradar", false],
    ["https://www.google.com", false],
    ["https://duckduckgo.com/?q=test", false],
    ["https://www.bing.com/search?q=test", false],
    ["https://search.brave.com/search?q=test", false],
    ["https://github.com/search?q=test", true],
    ["not a url at all", true],
    ["example.com", true],
  ])("answers for %s", (url, scannable) => {
    expect(classifyScanTarget(url).scannable).toBe(scannable);
  });
});

describe("extension scan-lifecycle deadlines", () => {
  const start = 1_800_000_000_000;

  it("treats a fresh record as live", () => {
    expect(
      isScanInProgressStale({ mode: "quick", startedAt: start }, start + 1_000),
    ).toBe(false);
  });

  it("treats a quick scan past its own ceiling as dead", () => {
    // Without this, a service worker killed mid-scan leaves the popup pinned
    // on "Scanning..." with the Scan button disabled and no way back.
    const past = start + VULNRADAR.scanTimeoutMs + 60_000;
    expect(
      isScanInProgressStale({ mode: "quick", startedAt: start }, past),
    ).toBe(true);
  });

  it("gives a crawl the longer crawl ceiling, not the quick one", () => {
    const justPastQuick = start + VULNRADAR.scanTimeoutMs + 60_000;
    expect(
      isScanInProgressStale({ mode: "deep", startedAt: start }, justPastQuick),
    ).toBe(false);
    const pastCrawl = start + VULNRADAR.crawlTimeoutMs + 60_000;
    expect(
      isScanInProgressStale({ mode: "deep", startedAt: start }, pastCrawl),
    ).toBe(true);
  });

  it("reports the remaining window and floors it at zero", () => {
    expect(
      scanInProgressTimeLeftMs({ mode: "quick", startedAt: start }, start),
    ).toBeGreaterThan(VULNRADAR.scanTimeoutMs);
    expect(
      scanInProgressTimeLeftMs(
        { mode: "quick", startedAt: start },
        start + VULNRADAR.scanTimeoutMs + 10 * 60_000,
      ),
    ).toBe(0);
  });
});

describe("extension design tokens", () => {
  it("exposes the dark ramp as the theme-agnostic solid colour", () => {
    expect(SEVERITY_SOLID).toEqual(extensionTokens.themes.dark.severity);
  });
});

describe("extension severity ranks", () => {
  it("rank severities worst first, as the engine orders them", () => {
    const worstFirst = (
      Object.keys(SEVERITY_RANK) as (keyof typeof SEVERITY_RANK)[]
    ).sort((a, b) => SEVERITY_RANK[b] - SEVERITY_RANK[a]);
    expect(worstFirst).toEqual(["critical", "high", "medium", "low", "info"]);
  });
});

describe("extension scanner categories", () => {
  it("starts the settings with the same families on and off", () => {
    expect(Object.keys(DEFAULT_SETTINGS.families).sort()).toEqual(
      CATEGORIES.map((c) => c.id).sort(),
    );
    for (const category of CATEGORIES) {
      expect(
        DEFAULT_SETTINGS.families[category.id],
        `${category.id} in DEFAULT_SETTINGS`,
      ).toBe(category.defaultEnabled);
    }
  });
});
