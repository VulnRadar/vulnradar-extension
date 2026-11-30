// The one-time agreement the extension takes before it sends any page address.
// Scans (runScan) and Site Alerts lookups (checkReputation) both wait for it.

import { get, set } from "./storage";
import type { ConsentRecord } from "./storage";

/** Raise this only when what the user agrees to changes, so it is asked again. */
export const CONSENT_VERSION = 1;

export const CONSENT_NEEDED =
  "Agree to the scanning rules first. Open the VulnRadar popup or Settings.";

export function isCurrentConsent(
  consent: ConsentRecord | null | undefined,
): boolean {
  return consent?.version === CONSENT_VERSION;
}

export async function hasConsent(): Promise<boolean> {
  return isCurrentConsent(await get("consent"));
}

export async function giveConsent(): Promise<void> {
  await set("consent", { version: CONSENT_VERSION, acceptedAt: Date.now() });
}
