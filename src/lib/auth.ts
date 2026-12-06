// Auth flow. The extension uses API-key auth (matches main repo's
// CONFIG_API_KEY_PREFIX = "vr_live_"). Two ways to set the key:
//   1. pasteKey()    - user pastes a key from vulnradar.dev/profile
//   2. clear()       - sign out
// After pasting, validate() hits /auth/me to confirm the key works
// and to fetch the user/plan/role. Stores the result in storage.auth.

import { VULNRADAR } from "./constants";
import { api, isAuthRejection, isTermsRefusal } from "./api";
import { get, getApiKey, set, remove, clearDerivedCaches } from "./storage";
import type { AuthMe } from "./types";

export function looksLikeApiKey(input: string): boolean {
  return VULNRADAR.apiKeyPattern.test(input.trim());
}

export async function pasteKey(rawKey: string): Promise<AuthMe> {
  const key = rawKey.trim();
  if (!looksLikeApiKey(key)) {
    throw new Error(
      `That doesn't look like a VulnRadar API key. Expected format: vr_live_ followed by 64 hex characters.`,
    );
  }
  const previous = await get("auth");
  const result = await api.me(key);
  // Another account must not inherit the first one's history and results. No
  // previous account counts too: someone who signed out on an older version
  // still has the old account's data on the device.
  if (!previous || previous.me.userId !== result.body.userId) {
    await clearDerivedCaches();
  }
  await set("auth", { apiKey: key, me: result.body });
  return result.body;
}

export async function clear(): Promise<void> {
  await remove("auth");
  await clearDerivedCaches();
}

export interface RefreshMeResult {
  readonly me: AuthMe | null;
  /** True when an API key is stored but the most recent /me call failed
   *  for a reason other than the key being rejected (network error,
   *  timeout, 5xx, or any other non-2xx status). Lets the UI show
   *  "Failed to connect" instead of "Not connected" - the key is
   *  presumably fine, VulnRadar's API just didn't answer. */
  readonly connectionFailed: boolean;
  /** True when the key is good but refused until new terms are accepted. */
  readonly termsRequired: boolean;
}

/**
 * Re-validates the stored key against /me.
 *   - No key stored: { me: null, connectionFailed: false } - genuinely
 *     not connected.
 *   - Key rejected as invalid (401): clears storage and returns
 *     { me: null, connectionFailed: false } - also "not connected",
 *     the user needs to paste a working key.
 *   - Refused until new terms are accepted (403): storage is left alone, and
 *     the last known account is returned with termsRequired.
 *   - Any other failure (network error, timeout, 5xx, another refusal):
 *     storage is left alone and this returns { me: null, connectionFailed: true } - the
 *     key is likely fine, the API just didn't respond.
 * Used at extension startup to detect stale keys.
 */
export async function refreshMe(): Promise<RefreshMeResult> {
  const auth = await get("auth");
  const none = { connectionFailed: false, termsRequired: false };
  if (!auth) return { ...none, me: null };
  try {
    const result = await api.me(auth.apiKey);
    // Signed out, or another key saved, while this request was out: its answer
    // is not this call's to write back.
    if ((await getApiKey()) !== auth.apiKey) return { ...none, me: null };
    await set("auth", { apiKey: auth.apiKey, me: result.body });
    return { ...none, me: result.body };
  } catch (err) {
    if (isAuthRejection(err)) {
      // Only the key that was refused is removed, not one pasted since.
      if ((await getApiKey()) === auth.apiKey) await clear();
      return { ...none, me: null };
    }
    if (isTermsRefusal(err)) {
      return { ...none, me: auth.me, termsRequired: true };
    }
    return { ...none, me: null, connectionFailed: true };
  }
}
