import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reset, storageData } from "./_polyfill-fake";
import { installFetch, seedAuth } from "./_helpers";

vi.mock("webextension-polyfill", async () => ({
  default: (await import("./_polyfill-fake")).fake,
}));

import { runScan } from "../src/lib/scan";
import { DEFAULT_SETTINGS } from "../src/lib/types";

/**
 * What the extension reads from API v4 that v3 said differently: one scan id,
 * the daily scan count in the start response's quota block, a failure's
 * sentence in errorMessage, and camelCase history rows.
 */

beforeEach(() => {
  reset();
  seedAuth();
});
afterEach(() => vi.unstubAllGlobals());

const SCAN = { url: "https://example.com/a", settings: DEFAULT_SETTINGS };

describe("a scan on API v4", () => {
  it("caches the plan's daily scans from the quota block", async () => {
    installFetch();
    await runScan(SCAN);
    expect(storageData.rateLimitInfo).toEqual({
      remaining: 24,
      limit: 25,
      resetsAt: "2026-12-22T00:00:00.000Z",
    });
  });

  it("does not cache a crawl's quota, which is charged after the reply", async () => {
    installFetch();
    await runScan({ ...SCAN, mode: "deep" });
    expect(storageData.rateLimitInfo).toBeUndefined();
  });

  it("keeps null as unlimited", async () => {
    installFetch({
      quota: {
        scans: { limit: null, used: 3, remaining: null, resetsAt: "x" },
        requests: null,
      },
    });
    await runScan(SCAN);
    expect(storageData.rateLimitInfo).toMatchObject({
      limit: null,
      remaining: null,
    });
  });

  it("caches nothing when the server leaves the quota out", async () => {
    installFetch({ quota: undefined });
    await runScan(SCAN);
    expect(storageData.rateLimitInfo).toBeUndefined();
  });

  it("stores the history row with v4's keys and the scan id", async () => {
    installFetch();
    await runScan(SCAN);
    expect((storageData.historyCache as unknown[])[0]).toMatchObject({
      id: "a".repeat(32),
      findingsCount: 0,
      scannedAt: "2026-10-26T12:00:00.000Z",
    });
  });

  it("shows a failed scan's errorMessage", async () => {
    installFetch({ failure: "The page could not be reached." });
    await expect(runScan(SCAN)).rejects.toThrow(
      "The page could not be reached.",
    );
  });

  it("refuses a scan id that is not 32 hex characters before polling with it", async () => {
    const net = installFetch({ scanId: "../auth/me" });
    await expect(runScan(SCAN)).rejects.toThrow(/usable scan id/);
    expect(net.calls.some((c) => c.url.pathname.includes("/status/"))).toBe(
      false,
    );
  });
});
