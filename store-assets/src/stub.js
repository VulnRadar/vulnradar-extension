// Fakes the extension API and network with made-up data so the built pages
// render outside a browser extension. Used only by render.mjs.
(() => {
  const page = location.pathname.split("/").pop();
  const url = "https://shop.example.com/";
  const me = { userId: 1, email: "you@example.com", name: null, plan: "pro_supporter", role: "user", totpEnabled: false, twoFactorMethod: null, avatarUrl: null };
  const finding = (id, severity, title, description) => ({ id, severity, title, description, category: "headers", evidence: "" });
  const result = {
    url,
    scannedAt: new Date(Date.now() - 120000).toISOString(),
    duration: 2100,
    dangerScore: 6,
    summary: { critical: 0, high: 2, medium: 1, low: 0, info: 0, total: 3 },
    scanPublicId: "0".repeat(32),
    findings: [
      finding("a", "high", "Missing Content-Security-Policy header", "No policy limits where scripts may load from."),
      finding("b", "high", "Session cookie lacks the Secure flag", "The cookie can be sent over plain HTTP."),
      finding("c", "medium", "Server version disclosed", "The Server header names an exact version."),
    ],
  };
  // Only the theme is set, so everything else shows the shipped defaults.
  // No rateLimitInfo, so no quota figures appear.
  const store = { schemaVersion: 99, consent: { version: 1, acceptedAt: 0 }, auth: { apiKey: "vr_live_" + "0".repeat(64), me }, settings: { theme: "dark" }, lastResult: result, historyCache: [], historyFetchedAt: Date.now() };
  const listeners = [];
  const event = { addListener() {}, removeListener() {} };
  const pick = (keys) => Object.fromEntries([].concat(keys).filter((k) => k in store).map((k) => [k, store[k]]));
  window.chrome = window.browser = {
    runtime: {
      id: "render",
      getManifest: () => ({ version: "0.0.0" }),
      getURL: (p) => "/" + p,
      sendMessage: async () => undefined,
      onMessage: { addListener: (f) => listeners.push(f), removeListener() {} },
    },
    storage: {
      local: {
        get: async (keys) => structuredClone(keys == null ? store : pick(keys)),
        set: async (o) => void Object.assign(store, o),
        remove: async () => {},
      },
      onChanged: event,
    },
    tabs: { query: async () => [{ id: 1, url }], create: async () => {}, sendMessage: async () => {} },
  };
  window.fetch = async (input) => {
    const ok = String(input).endsWith("/api/v3/auth/me");
    return new Response(JSON.stringify(ok ? me : {}), { status: ok ? 200 : 404 });
  };

  // The card slides in. Without this a screenshot can catch it half way, which
  // depends on how much else the page is waiting for. Animations are switched
  // off inside every shadow root; the card then shows its final state.
  const attach = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (init) {
    const root = attach.call(this, init);
    const sheet = new CSSStyleSheet();
    sheet.replaceSync("*{animation:none!important}");
    root.adoptedStyleSheets = [sheet];
    return root;
  };

  // Hides what goes stale: version numbers and family counts, plus the popup's
  // timing line (it has a middle dot), "cached" chip and empty history block.
  const HIDE = {
    "popup.html": ".popup-footer,.families-chip,.stale-chip,.result-sub-row,#app > .section",
    "options.html": ".sidebar-version,#families .count-chip",
  };
  addEventListener("load", () => {
    if (HIDE[page]) {
      const style = document.createElement("style");
      // The footer count is only made invisible so "Full report" stays on the right.
      style.textContent = `${HIDE[page]}{display:none!important}.result-footer > span{visibility:hidden}`;
      document.head.append(style);
    }
    if (page === "options.html") {
      const section = new URLSearchParams(location.search).get("section");
      setTimeout(() => document.querySelector(`a.nav-item[href="#${section}"]`).click(), 300);
    }
    if (page === "site.html") {
      const data = { host: "checkout.example.com", dangerScore: 5, verdict: "caution", severityCounts: { critical: 0, high: 1, medium: 1, low: 0, info: 0 }, lastScannedAt: new Date(Date.now() - 120000).toISOString() };
      setTimeout(() => listeners.forEach((f) => f({ kind: "reputation:known", host: data.host, data }, { id: "render" }, () => {})), 300);
    }
  });
})();
