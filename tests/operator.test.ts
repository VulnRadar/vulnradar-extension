import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.doUnmock("../src/lib/constants");
  vi.resetModules();
});

async function legalLinks(apiHost: string): Promise<string> {
  vi.resetModules();
  vi.doMock("../src/lib/constants", () => ({ VULNRADAR: { apiHost } }));
  const { LegalLinks } = await import("../src/popup/components/consent-notice");
  return JSON.stringify(LegalLinks());
}

describe("the operator line under the policy links", () => {
  it("names WSLATL LLC in the hosted build", async () => {
    expect(await legalLinks("https://vulnradar.dev")).toContain(
      "VulnRadar is operated by WSLATL LLC",
    );
  });

  it("does not name it as the operator of a self-hosted instance", async () => {
    expect(await legalLinks("https://scan.example.com")).not.toContain(
      "WSLATL",
    );
  });
});
