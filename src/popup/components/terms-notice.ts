// Shown by the popup and Options while VulnRadar refuses the saved key
// because its Terms of Service changed. The key is kept; the terms are
// accepted on the website, which asks for it once you are signed in.

import { html, type TemplateResult } from "lit-html";
import { VULNRADAR } from "../../lib/constants";

export function TermsNotice(): TemplateResult {
  return html`
    <div class="target-warning" role="status">
      <div class="target-warning-text">
        <span class="target-warning-icon" aria-hidden="true">&#9888;</span>
        <span
          >Please accept the updated Terms of Service to keep scanning.
          <a
            href="${VULNRADAR.apiHost}/dashboard"
            target="_blank"
            rel="noreferrer"
            >Review and accept them on VulnRadar</a
          >. Your API key is still saved.</span
        >
      </div>
    </div>
  `;
}
