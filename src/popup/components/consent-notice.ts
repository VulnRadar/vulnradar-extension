// The agreement shown by the popup, Options and the welcome page until the user
// accepts it (lib/consent.ts), and the policy links all three keep showing.

import { html, type TemplateResult } from "lit-html";
import { VULNRADAR } from "../../lib/constants";

function policy(path: string, label: string): TemplateResult {
  return html`<a
    href="${VULNRADAR.apiHost}/legal/${path}"
    target="_blank"
    rel="noreferrer"
    >${label}</a
  >`;
}

export function LegalLinks(): TemplateResult {
  // Someone else operates a self-hosted instance, so only the hosted build says it.
  const hosted = VULNRADAR.apiHost === "https://vulnradar.dev";
  return html`
    <nav class="legal-links" aria-label="Policies">
      ${policy("terms", "Terms")} ${policy("privacy", "Privacy")}
      ${policy("acceptable-use", "Acceptable use")}
      ${hosted ? html`<span>VulnRadar is operated by WSLATL LLC</span>` : null}
    </nav>
  `;
}

export function ConsentNotice(onAgree: () => void): TemplateResult {
  return html`
    <section class="consent" aria-labelledby="consent-title">
      <h2 id="consent-title">Before you scan</h2>
      <p>
        <strong>Only scan sites you own or have permission to test.</strong>
        You are
        ${policy(
          "acceptable-use#scanning-responsibility",
          "responsible for having that permission",
        )}.
        If you scan a site without it, the
        ${policy("terms#indemnification", "liability is yours")}. See also
        ${policy("terms#authorized-use-only", "authorized use only")}.
      </p>
      <p>
        A scan sends the page's address to ${VULNRADAR.apiHost} and saves the
        result to your account. Site Alerts, on unless you turn it off in
        Settings, sends the address of public pages you open, without anything
        after ? or #, to look up past results. No page address is sent until you
        agree.
      </p>
      <p>
        By choosing I agree you accept the ${policy("terms", "Terms")}, the
        ${policy("privacy", "Privacy Policy")} and the
        ${policy("acceptable-use", "Acceptable Use Policy")}.
      </p>
      <button type="button" class="consent-agree" @click=${onAgree}>
        I agree
      </button>
    </section>
  `;
}
