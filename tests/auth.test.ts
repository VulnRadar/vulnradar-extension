import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reset, storageData } from "./_polyfill-fake";
import { API_KEY } from "./_helpers";

vi.mock("webextension-polyfill", async () => ({
  default: (await import("./_polyfill-fake")).fake,
}));

import { refreshMe } from "../src/lib/auth";
import type { AuthMe } from "../src/lib/types";

/**
 * The stored key is deleted only when VulnRadar says the key itself is no
 * good, which it answers with 401. A 403 refuses a good key: after a change of
 * terms every request gets one until the owner accepts them on the website,
 * and deleting the key then would sign every installed copy out.
 */

const ME = { email: "someone@example.com" } as unknown as AuthMe;
const STORED = { apiKey: API_KEY, me: ME };

function answer(status: number, body: unknown): void {
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async () =>
        new Response(JSON.stringify(body), {
          status,
          headers: { "content-type": "application/json" },
        }),
    ),
  );
}

beforeEach(() => {
  reset();
  storageData.auth = STORED;
});
afterEach(() => vi.unstubAllGlobals());

describe("checking the stored key", () => {
  it.each([
    [
      "as the live server words it",
      {
        error:
          "Please accept the updated Terms of Service before using the API.",
        status: 403,
      },
    ],
    [
      "as the next server codes it",
      { error: "Refused", code: "TERMS_ACCEPTANCE_REQUIRED" },
    ],
  ])("keeps it and asks for the new terms, %s", async (_, body) => {
    answer(403, body);
    expect(await refreshMe()).toEqual({
      me: ME,
      connectionFailed: false,
      termsRequired: true,
    });
    expect(storageData.auth).toEqual(STORED);
  });

  it.each([
    ["a missing scope", { error: "Refused", code: "SCOPE_MISSING" }],
    ["any other refusal", { error: "Refused" }],
    ["a page that is not from VulnRadar", "<html>blocked</html>"],
  ])(
    "keeps it, and does not call itself connected, on 403 for %s",
    async (_, body) => {
      answer(403, body);
      expect(await refreshMe()).toEqual({
        me: null,
        connectionFailed: true,
        termsRequired: false,
      });
      expect(storageData.auth).toEqual(STORED);
    },
  );

  it("deletes it on 401, when the key is unknown or revoked", async () => {
    answer(401, { error: "Invalid or revoked API key." });
    expect(await refreshMe()).toEqual({
      me: null,
      connectionFailed: false,
      termsRequired: false,
    });
    expect(storageData.auth).toBeUndefined();
  });

  it("keeps it when VulnRadar cannot answer", async () => {
    answer(503, { error: "Unavailable" });
    expect(await refreshMe()).toEqual({
      me: null,
      connectionFailed: true,
      termsRequired: false,
    });
    expect(storageData.auth).toEqual(STORED);
  });
});

// The pages are not rendered here (they need a document), so the prompt is
// held in place by its source.
describe("the prompt to accept new terms", () => {
  const source = (path: string) =>
    readFileSync(resolve(__dirname, "../src", path), "utf8");

  it("links to the website, where the terms are accepted", () => {
    expect(source("popup/components/terms-notice.ts")).toContain(
      "${VULNRADAR.apiHost}/dashboard",
    );
  });

  it.each([["popup/popup.ts"], ["options/options.ts"]])(
    "is shown by %s",
    (page) => {
      expect(source(page)).toContain("TermsNotice()");
    },
  );
});

describe("what stays on the device when the key goes", () => {
  const CACHES = {
    historyCache: [{ id: "a".repeat(32), url: "https://example.com/" }],
    lastResult: { url: "https://example.com/" },
    lastScanCompletion: { url: "https://example.com/", finishedAt: 1 },
    reputationCache: { "example.com": { cachedAt: 1 } },
    offeredScans: { "7": { host: "example.com" } },
    rateLimitInfo: { remaining: 3, limit: 5, resetsAt: null },
  };
  const OWN = {
    settings: { theme: "dark" },
    mutedPatterns: ["https://example.org/*"],
    consent: { version: 1, acceptedAt: 0 },
  };

  beforeEach(() => {
    Object.assign(storageData, CACHES, OWN);
  });

  it("signing out removes the previous account's history and results, and keeps the user's own settings", async () => {
    const { clear } = await import("../src/lib/auth");
    await clear();
    expect(storageData.auth).toBeUndefined();
    for (const key of Object.keys(CACHES)) {
      expect(storageData[key], key).toBeUndefined();
    }
    for (const [key, value] of Object.entries(OWN)) {
      expect(storageData[key], key).toEqual(value);
    }
  });

  it("a key the server rejects takes the old account's data with it", async () => {
    answer(401, { error: "Invalid API key" });
    await refreshMe();
    expect(storageData.auth).toBeUndefined();
    expect(storageData.historyCache).toBeUndefined();
  });

  it("a key for a different account does not inherit the first account's data", async () => {
    const { pasteKey } = await import("../src/lib/auth");
    storageData.auth = { apiKey: API_KEY, me: { userId: 1 } };
    answer(200, { userId: 2, email: "other@example.com" });
    await pasteKey(API_KEY);
    expect((storageData.auth as { me: { userId: number } }).me.userId).toBe(2);
    expect(storageData.historyCache).toBeUndefined();
    expect(storageData.lastResult).toBeUndefined();
  });

  it("a key saved after signing out on an older version does not inherit the data either", async () => {
    const { pasteKey } = await import("../src/lib/auth");
    delete storageData.auth;
    answer(200, { userId: 2, email: "other@example.com" });
    await pasteKey(API_KEY);
    expect(storageData.historyCache).toBeUndefined();
    expect(storageData.lastResult).toBeUndefined();
  });

  it("an answer that arrives after signing out does not sign the user back in", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        delete storageData.auth;
        return new Response(JSON.stringify({ userId: 1, email: "a@b.c" }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );
    const result = await refreshMe();
    expect(result.me).toBeNull();
    expect(storageData.auth).toBeUndefined();
  });

  it("a refusal of the old key does not remove a key saved in the meantime", async () => {
    const NEW = { apiKey: `vr_live_${"b".repeat(64)}`, me: { userId: 1 } };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        storageData.auth = NEW;
        return new Response(JSON.stringify({ error: "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }),
    );
    await refreshMe();
    expect(storageData.auth).toEqual(NEW);
    expect(storageData.historyCache).toEqual(CACHES.historyCache);
  });

  it("a new key for the same account keeps its data", async () => {
    const { pasteKey } = await import("../src/lib/auth");
    storageData.auth = { apiKey: API_KEY, me: { userId: 1 } };
    answer(200, { userId: 1, email: "same@example.com" });
    await pasteKey(API_KEY);
    expect(storageData.historyCache).toEqual(CACHES.historyCache);
  });
});
