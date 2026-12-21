// Shared types for the VulnRadar browser extension.
// Kept minimal — only the fields the popup/options actually need.
// All field names mirror the API's JSON shape verbatim so JSON.parse
// drops in cleanly without remapping.

export type Severity = "critical" | "high" | "medium" | "low" | "info";

export const SEVERITY_RANK: Record<Severity, number> = {
  critical: 5,
  high: 4,
  medium: 3,
  low: 2,
  info: 1,
};

/**
 * Filled severity colour, re-exported from lib/tokens.ts so the rails, dots,
 * chips and popup.css badges all read one ramp. The hand-written copy this
 * replaces had drifted from the app on three of five values: low was Tailwind
 * blue-500, info was Tailwind gray-500, and medium was blue-adjacent yellow.
 */
export { SEVERITY_SOLID as SEVERITY_HEX } from "./tokens";

export type ScannerCategory =
  | "headers"
  | "ssl"
  | "tls"
  | "content"
  | "cookies"
  | "configuration"
  | "information-disclosure"
  | "dns"
  | "email"
  | "api"
  | "code"
  | "secrets-extended"
  | "vibe-code"
  | "client-side"
  | "supply-chain"
  | "host-validation"
  | "reputation"
  | "active-probes";

export type AiVerdict = "confirmed" | "possible_fp" | "uncertain";

export interface CodeExample {
  readonly label: string;
  readonly language: string;
  readonly code: string;
}

export interface Vulnerability {
  readonly id: string;
  readonly title: string;
  readonly severity: Severity;
  readonly category: ScannerCategory;
  readonly description: string;
  readonly evidence: string;
  readonly riskImpact?: string;
  readonly explanation?: string;
  readonly fixSteps?: readonly string[];
  readonly codeExamples?: readonly CodeExample[];
  readonly references?: readonly string[];
  readonly confidence?: number;
  readonly detectionMethod?: string;
  readonly aiVerdict?: AiVerdict;
  readonly aiConfidence?: number;
  readonly aiReason?: string;
}

export interface ScanSummary {
  readonly critical: number;
  readonly high: number;
  readonly medium: number;
  readonly low: number;
  readonly info: number;
  readonly total: number;
}

export interface ScanRequest {
  readonly url: string;
  readonly scanners?: readonly ScannerCategory[];
  /**
   * Opt in to the curated port and service sweep. This is the field the API
   * actually reads (app/api/v4/scan/route.ts). It replaced a per-service
   * `probes: ["ssh:22", ...]` array that the extension went on sending long
   * after every server handler had stopped reading it, which is why the
   * whole Service Probes panel was a no-op. Like active probing, it needs
   * the target domain verified on the account.
   */
  readonly portScan?: boolean;
}

/**
 * Mirrors SafetyRating from lib/scanner/safety-rating.ts -- the single
 * canonical safe/caution/unsafe tier every surface (web app, extension,
 * webhooks, emails) should show for the same findings, instead of each
 * one re-deriving its own threshold from raw severity counts.
 */
export type SafetyVerdict = "safe" | "caution" | "unsafe";

export interface ScanResult {
  readonly url: string;
  readonly scannedAt: string;
  readonly duration: number;
  readonly findings: readonly Vulnerability[];
  readonly summary: ScanSummary;
  readonly responseHeaders?: Readonly<Record<string, string>>;
  readonly dangerScore?: number;
  /** Not always populated by every scan-completion response yet -- see
   *  reputation-card.ts's verdictFor() for how a missing value is handled. */
  readonly verdict?: SafetyVerdict;
  readonly engineConfidence?: number;
  /** Branches of the async check layer ("dns" | "tls" | "live-fetch") that
   *  ran out of time budget. A branch listed here means "not checked", not
   *  "checked and clean", so a zero-finding result with a non-empty list is
   *  not an all-clear and must not be shown as one. */
  readonly incomplete?: readonly string[];
  /** The scan's one id in API v4: 32 hex characters, the same one the web
   *  app's URLs use (?scan=) and GET /history hands back, so a row cached from
   *  a local scan and one fetched from the server are the same shape. v3's
   *  numeric scanHistoryId is gone. */
  readonly id?: string;
  readonly notes?: string;
  /** Set when the scan followed a redirect away from the requested URL (e.g. a
   *  page behind a login bouncing to /login). Surfaced from the server's
   *  result_meta so the popup can warn this is the landed page, not the one
   *  asked for. */
  readonly redirect?: {
    readonly requestedUrl: string;
    readonly finalUrl: string;
    readonly kind: "login" | "other";
    readonly reason: string;
  };
}

/** One window of a quota. A null limit or remaining means unlimited. */
export interface QuotaWindow {
  readonly limit: number | null;
  readonly used: number;
  readonly remaining: number | null;
  readonly resetsAt: string;
}

/** The quota block a scan start answers with; scans is the plan's daily count. */
export interface Quota {
  readonly scans: QuotaWindow;
  readonly requests: QuotaWindow | null;
}

/**
 * POST /api/v4/scan and /scan/crawl never return a finished ScanResult: a
 * crawl can take minutes, so the server answers 202 at once with just an id
 * to poll. GET /api/v4/scan/status/[id] is the only way to learn the outcome.
 */
export interface ScanJobStarted {
  readonly id: string;
  readonly status: "pending";
  /** Left out when the server could not read the figures. */
  readonly quota?: Quota;
}

export interface ScanStatusResponse {
  readonly id: string;
  readonly status: "pending" | "running" | "completed" | "failed";
  readonly currentCategory: string | null;
  readonly categoriesCompleted: number;
  readonly categoriesTotal: number;
  readonly elapsedMs: number;
  /** Present only once status === "completed". */
  readonly result?: ScanResult;
  /** Present only once status === "failed". */
  readonly errorMessage?: string;
}

/**
 * Report formats GET /api/v4/history/[id]/report accepts. Mirrors that
 * route's own FORMATS list; the extension exposes the four a person would
 * plausibly want from a popup (the server also accepts "markdown" as an
 * alias for "md", and "compliance", neither of which needs its own button).
 */
export type ReportFormat = "sarif" | "pdf" | "md" | "json";

/** The closed set above as a value, so the background can refuse a format
 *  that did not come from the popup's own buttons. */
export const REPORT_FORMATS: readonly ReportFormat[] = [
  "sarif",
  "pdf",
  "md",
  "json",
];

export function isReportFormat(value: unknown): value is ReportFormat {
  return (
    typeof value === "string" &&
    (REPORT_FORMATS as readonly string[]).includes(value)
  );
}

/** A v4 scan id: 32 lowercase hex characters, the only form its paths accept. */
export const SCAN_ID_PATTERN = /^[0-9a-f]{32}$/;

export interface ScanHistoryRow {
  /**
   * The scan's opaque public id, a 32-character hex string.
   *
   * The only id a scan has in API v4, and the only one its paths accept.
   */
  readonly id: string;
  readonly url: string;
  readonly summary: ScanSummary;
  readonly findingsCount: number;
  readonly duration: number;
  readonly scannedAt: string;
  readonly source: "web" | "api";
  /**
   * Present so a scan that never finished is not drawn as a clean one. A
   * pending or failed row carries `summary: {}`, `findingsCount: 0` and
   * `duration: 0`, which is indistinguishable from a real zero-finding
   * result unless you read this.
   */
  readonly status: "pending" | "running" | "completed" | "failed";
  /** Objects, not strings: the API returns {tag, source} per tag. */
  readonly tags: readonly { readonly tag: string; readonly source: string }[];
}

export type Plan = "free" | "pro" | "team" | "business";
export type Role = "user" | "support" | "moderator" | "admin";
export type ScanMode = "quick" | "deep";

// GET /api/version is public (no API key) and not versioned -- see
// app/api/version/route.ts in the main repo. Only the fields the extension
// actually reads are declared.
export interface VersionResponse {
  readonly current: string;
}

export interface AuthMe {
  readonly userId: number;
  readonly email: string;
  readonly name: string | null;
  readonly plan: Plan;
  readonly role: Role;
  readonly totpEnabled: boolean;
  readonly twoFactorMethod: "app" | "email" | null;
  readonly avatarUrl: string | null;
}

export type ThemeMode = "light" | "dark" | "system";

export type AutoScanMode = "off" | "onTabFocus" | "onPageLoad" | "onUrlChange";

export type NotificationThreshold =
  "off" | "critical" | "high" | "medium" | "all";

/** Which screen corner the on-page site-alert card (reputation-card.ts)
 *  renders in. Applied via a data attribute the card's Chrome() renderer
 *  sets on every render, matched against sibling CSS overrides - see
 *  CARD_CSS in content/reputation-card.ts. */
export type CardPosition =
  "top-right" | "top-left" | "bottom-right" | "bottom-left";

export interface Settings {
  readonly autoScan: AutoScanMode;
  /** Minimum seconds between any two auto-scans, across all sites. */
  readonly autoScanThrottleSeconds: number;
  /** Hours before auto-scan may scan the same site again. 0 turns the
   *  per-site cooldown off and leaves only the global throttle above. */
  readonly autoScanHostCooldownHours: number;
  readonly families: Readonly<Record<ScannerCategory, boolean>>;
  /** Curated port and service sweep. Needs a verified domain, so it is off
   *  by default and a scan requesting it on an unverified domain is
   *  rejected by the API rather than silently downgraded. */
  readonly portScan: boolean;
  readonly scanMode: "quick" | "deep";
  readonly notifyThreshold: NotificationThreshold;
  readonly notifySound: boolean;
  readonly openDashboardOnNotify: boolean;
  readonly theme: ThemeMode;
  readonly compactMode: boolean;
  readonly whitelist: readonly string[];
  readonly blacklist: readonly string[];
  readonly pauseUntil: number | null;
  /**
   * The two independent halves of the on-page site-alert card, split out
   * so each can be turned off without the other: `showScanResults` gates
   * the card shown when the current page HAS a known prior scan
   * (`ReputationResponse.known === true`); `showScanPrompts` gates the
   * card offering to scan a page that DOESN'T. Both on (the default)
   * reproduces the old single `siteAlertsEnabled` toggle's "show
   * everything" behavior; both off reproduces its "show nothing".
   * Independent of autoScan -- this is about showing a prompt, not
   * triggering scans. Per-site mutes live separately in storage as
   * `mutedHosts` (see lib/storage.ts), not here, so muting one site
   * doesn't round-trip the entire settings object.
   */
  readonly showScanResults: boolean;
  readonly showScanPrompts: boolean;
  /** Screen corner for the on-page site-alert card. Defaults to
   *  top-right, matching the card's original hardcoded position. */
  readonly cardPosition: CardPosition;
}

export const DEFAULT_SETTINGS: Settings = {
  autoScan: "off",
  autoScanThrottleSeconds: 60,
  autoScanHostCooldownHours: 6,
  families: {
    headers: true,
    ssl: true,
    tls: true,
    content: true,
    cookies: true,
    configuration: true,
    "information-disclosure": true,
    dns: true,
    email: true,
    api: true,
    code: true,
    "secrets-extended": true,
    "vibe-code": true,
    "client-side": true,
    "supply-chain": true,
    "host-validation": true,
    reputation: true,
    // Submits real requests to the target instead of only reading its
    // responses -- off by default, same rule as the main app's scan form.
    // This single toggle sends the legacy "active-probes" umbrella selector,
    // which the engine runs as all nine active probes (the web app splits it
    // into nine per-probe toggles; see lib/scanner/active-probe-catalog.ts).
    "active-probes": false,
  },
  portScan: false,
  scanMode: "quick",
  notifyThreshold: "high",
  notifySound: false,
  openDashboardOnNotify: true,
  theme: "system",
  compactMode: false,
  whitelist: [],
  blacklist: [],
  pauseUntil: null,
  showScanResults: true,
  showScanPrompts: true,
  cardPosition: "top-right",
};

export interface AuthState {
  readonly apiKey: string;
  readonly me: AuthMe;
}

/**
 * Mirrors ScanReputationResponse from
 * app/api/v4/scan/reputation/route.ts verbatim -- field names and
 * null-vs-value semantics are a contract with that endpoint.
 */
export interface ReputationSeverityCounts {
  readonly critical: number;
  readonly high: number;
  readonly medium: number;
  readonly low: number;
  readonly info: number;
}

export interface ReputationResponse {
  readonly known: boolean;
  readonly host: string;
  readonly dangerScore: number | null;
  /** The canonical tier -- see SafetyVerdict. null when known is false, or
   *  (for a result cached locally from a scan the extension just ran, see
   *  cacheReputationFromScan) when the scan-completion response the value
   *  would come from didn't include one. */
  readonly verdict: SafetyVerdict | null;
  readonly severityCounts: ReputationSeverityCounts | null;
  readonly lastScannedAt: string | null;
  /** The source scan's id (32 hex characters). */
  readonly scanId: string | null;
  /**
   * "exact" when the result is a scan of the precise page asked about, "host"
   * when it is the host-level fallback: a scan of a DIFFERENT page on the same
   * host. The API has returned this since the exact-match branch was added and
   * this type never carried it, which is part of why nothing here sent the
   * `url` that branch needs. Optional because a result cached locally from a
   * scan the extension just ran (cacheReputationFromScan) has no API response
   * behind it.
   */
  readonly matchType?: "exact" | "host" | null;
  /**
   * The exact URL that produced an "exact" result, echoing back what was
   * asked. Always null on a host fallback, deliberately: that match is
   * somebody else's scan of an unrelated page, and returning its URL would
   * hand over whatever it contained.
   */
  readonly scannedUrl?: string | null;
}

/** The plan's daily scans, from a scan start's quota. A null limit is unlimited. */
export interface RateLimitInfo {
  readonly remaining: number | null;
  readonly limit: number | null;
  readonly resetsAt: string | null;
}

/** Every v4 error: a sentence, a code from a closed list, and the request id. */
export interface ApiError {
  readonly error: string;
  readonly code?: string;
  readonly requestId?: string;
  readonly details?: Readonly<Record<string, unknown>>;
}
