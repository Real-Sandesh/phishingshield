# PhishingShield security

## Report a concern

Use **Security → Report a vulnerability** on the GitHub repository if private reporting is enabled. Otherwise contact the maintainer privately through their published contact channel. If no private channel is listed, request one in an issue without disclosing technical details.

Include the affected version or commit, route, browser or Node version, observed impact, and a reproducible example using fictional data. Redact tokens, real links, identities, cookies and IP addresses. Never attach an environment file, a database, a raw callback URL or an unredacted capture. Keep testing on a local instance with temporary accounts.

## Security boundaries

- Account identity comes from the server session. The Node API verifies Google ID tokens with the Google library and stores local password verifiers using salted scrypt. Production requires HTTPS and host-only HttpOnly session cookies. Logout revokes the session. An API restart ends all sessions.
- SQLite contains private profile data. Restrict the directory and backups to the backend service account. Keep them outside the web root and all deployment uploads. The account listing command is for authorized operators only.
- Browser history contains redacted local findings and Academy results keyed by account. Browser storage can be read or changed by someone with access to that browser profile. Use a separate browser profile on shared devices. Clear saved activity from Settings before leaving an untrusted device.
- Local checks do not navigate to submitted sites. A live check can disclose a public URL, hostname or network metadata to inspected sites and providers. Never submit private links. Treat the score as guidance and verify sensitive requests independently.
- The scanner checks public addresses and redirects before connecting. Deploy it with outbound network restrictions, resource limits and gateway quotas. Deny access to private services, management networks and metadata endpoints. Avoid logging submissions, OAuth queries, bodies or cookies.
- Training uses same-origin browser tabs, fictional identities and short-lived state. The simulated machines share browser security boundaries. Never enter a real password or use real personal information.

## Before release

Keep secrets in the private root .env or the server host's secret settings. Keep all environment files out of Git. Review the staged diff privately. Run npm audit and npm run verify. Review the [audit report](SECURITY_AUDIT_REPORT.md) and the [deployment guide](README.md#vercel-setup).

If a credential is exposed, revoke or rotate it at the provider, update the backend, invalidate affected sessions and review access logs. Deleting a file from the current branch leaves earlier Git objects and copies intact. Coordinate any history cleanup with the repository owner.
