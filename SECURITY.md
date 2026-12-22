# Security Policy

## Supported versions

Only the latest release of the extension receives security fixes.

## Reporting a vulnerability

Please do not open a public issue for a security vulnerability. Reports go to VulnRadar, operated by WSLATL LLC (a Missouri limited liability company, doing business as VulnRadar).

Email **security@vulnradar.dev** with the subject `[SECURITY] <short description>`. We acknowledge within 48 hours and aim to give a first assessment within 5 business days. Public disclosure is coordinated with the reporter, typically after 90 days.

Include:

- what the problem is and what it lets someone do
- the steps or a proof of concept that shows it
- the extension version, browser and browser version
- whether you want credit in the changelog entry for the fix

Do not put a live API key or personal data in the report.

## Scope

In scope:

- how the extension stores and sends your API key
- anything that lets a web page, another extension or another origin make the extension act or read its data
- data leaving the browser that [What leaves the browser](README.md#what-leaves-the-browser) does not describe
- permissions the extension asks for and does not need
- the release files and the way they are built and signed

Vulnerabilities in vulnradar.dev itself (the website, API and scanner) go to the same address; their policy is in [VulnRadar/vulnradar.dev](https://github.com/VulnRadar/vulnradar.dev/security/policy).

Out of scope: findings from automated tools with no demonstrated impact, and problems in a browser or in a service we do not control.

## Checking a release

Every release carries a `sha256sums.txt` signed by the release workflow. The commands to verify it are in [Releases](README.md#releases).
