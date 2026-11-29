import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reset } from "./_polyfill-fake";
import { API_KEY, installFetch } from "./_helpers";

vi.mock("webextension-polyfill", async () => ({
  default: (await import("./_polyfill-fake")).fake,
}));

import { api } from "../src/lib/api";
import type { ScanRequest } from "../src/lib/types";

/**
 * A scan the account does not mark is published on the host's public page when
 * the account's default says so, and it does by default. The extension sends
 * pages people are browsing, some without a click, so every scan it starts
 * says it is private.
 */

beforeEach(() => reset());
afterEach(() => vi.unstubAllGlobals());

const REQUEST: ScanRequest = { url: "https://example.com/account" };

describe("a scan the extension starts", () => {
  it("is private, for a single page", async () => {
    const net = installFetch();
    await api.scan(API_KEY, REQUEST);
    expect(net.to("/api/v3/scan")[0]!.body).toMatchObject({
      url: REQUEST.url,
      isPublic: false,
    });
  });

  it("is private, for a crawl", async () => {
    const net = installFetch();
    await api.scanCrawl(API_KEY, { ...REQUEST, urls: [] });
    expect(net.to("/api/v3/scan/crawl")[0]!.body).toMatchObject({
      isPublic: false,
    });
  });

  it("stays private whatever the caller passes", async () => {
    // These two calls are the only way a scan starts: nothing above them has
    // to be right.
    const net = installFetch();
    const asked = { ...REQUEST, isPublic: true } as ScanRequest;
    await api.scan(API_KEY, asked);
    await api.scanCrawl(API_KEY, asked);
    for (const path of ["/api/v3/scan", "/api/v3/scan/crawl"]) {
      expect(net.to(path)[0]!.body, path).toMatchObject({ isPublic: false });
    }
  });
});
