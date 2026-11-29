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
 * good, which it answers with 401. A 403 is about the account or the key's
 * rights: after a change of terms every request gets one until the owner
 * accepts them on the website, and deleting the key then would sign every
 * installed copy out.
 */

const ME = { email: "someone@example.com" } as unknown as AuthMe;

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
  storageData.auth = { apiKey: API_KEY, me: ME };
});
afterEach(() => vi.unstubAllGlobals());

describe("checking the stored key", () => {
  it.each([
    ["new terms to accept", "TERMS_ACCEPTANCE_REQUIRED"],
    ["a missing scope", "SCOPE_MISSING"],
    ["any other refusal", "FORBIDDEN"],
  ])("keeps it, and who it belongs to, on 403 for %s", async (_, code) => {
    answer(403, { error: "Refused", code });
    expect(await refreshMe()).toEqual({ me: ME, connectionFailed: false });
    expect(storageData.auth).toEqual({ apiKey: API_KEY, me: ME });
  });

  it("deletes it on 401, when the key is unknown or revoked", async () => {
    answer(401, { error: "Invalid or revoked API key." });
    expect(await refreshMe()).toEqual({ me: null, connectionFailed: false });
    expect(storageData.auth).toBeUndefined();
  });

  it("keeps it when VulnRadar cannot answer", async () => {
    answer(503, { error: "Unavailable" });
    expect(await refreshMe()).toEqual({ me: null, connectionFailed: true });
    expect(storageData.auth).toBeDefined();
  });
});
