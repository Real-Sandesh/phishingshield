# PhishingShield local release review

Reviewed 26 December 2026. Scope included repository code, Git objects, dependencies, the Node API, test databases, local browser flows, production assets and deployment configuration. This is a defensive code and functional review. It does not certify the deployed infrastructure or establish that every vulnerability has been found.

## A. Security findings and changes

| Area | Finding and action | Remaining boundary |
|---|---|---|
| Access control | Account profile reads now reject foreign origins and have a request budget. Updates select the authenticated account via parameterized SQL. Tests supplied conflicting account identifiers, quoted text and markup. | The browser uses account-specific keys for redacted activity. Direct browser storage access can still reveal or change these records. |
| Authentication | A pending Google sign-in could survive logout. Logout now cancels outstanding state and clears both cookies. A new authorization replaces the prior pending state for that browser. Tests cover state replay, nonce, issuer, audience, expiry, unverified email, PKCE, cookie attributes, session expiry and logout. | Google responses were simulated. The production callback, provider settings and proxy cookie forwarding still need verification. |
| Database | Checked SQLite statements, salted password hashing, profile projection and isolation. Tests use temporary or in-memory databases, including a restart test. | No production migration or data deletion. Host access controls and backup recovery require operational validation. |
| API and scanner | Checked consent, content types, request limits, origin handling, quotas, public IP validation, DNS checks, redirects, response bounds and static parsing. Invalid Vercel origins now disable inspection. QR image bounds and invalid input were tested. | Public live scanning requires network isolation and abuse controls. Process-local budgets can aggregate users behind a proxy and do not span instances. External feeds used fixtures. |
| Frontend | Checked React text rendering, CSP, local storage, redacted exports and private mode. Fixed the download action's accessible name. The production preview exercised the loaded policy, unavailable login state, retry and cross-tab sign-out through a temporary HTTP loopback proxy with an in-memory database. The production HTTPS requirement remains enabled outside the test harness. | A compromised browser profile remains outside the app's protection. Avoid sensitive input in public URL checks. |
| Simulation | Training channels now include the account scope and random round ID. A separate account was unable to join the guest exercise. Tests checked reset, scripted messages and absence of password inputs and external submissions. | The simulated machines run in the same browser origin. They provide educational separation only. |
| Configuration | Moved setup examples to the README and excluded all environment files from Git. Extended private file exclusions and build checks. | Automated pattern matching can miss unknown formats. Review staged changes before every push. |

Review references include the [OWASP Top 10](https://owasp.org/www-project-top-ten/) and [session management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). See [SECURITY.md](SECURITY.md) for private reporting and operational controls.

## B. Responsiveness and accessibility

Playwright checked 36 routes at 320, 375, 390, 430, 540, 600, 768, 900, 1024, 1151, 1280, 1440 and 1920 CSS pixels. All 468 combinations passed the layout assertions. Coverage includes the scanner aliases, email, SMS, batches, QR, login, notes, guide, simulation, practice, every Academy index and all 16 lessons, quizzes and scenarios, history, dashboard, settings and the missing-page fallback.

Axe checked every route at 320 and 1440 pixels. The automated checks found no violations in those states. Additional browser tests cover touch and landscape navigation, Escape and focus return, populated history, deletion, JSON export, language switching and two-tab simulation. The report was inspected in English and Nepali, including 320-pixel dark mode. These checks do not cover every possible interaction, real iOS hardware, Safari, Firefox, screen readers or all zoom levels.

## C. Performance

The scanner loads by route. Vite measured the main JavaScript chunk at 401.98 kB (124.31 kB gzip), down from 440.65 kB (138.51 kB gzip). The scanner now uses the existing tldts library to handle multi-level education suffixes and private hosting domains locally. Its combined modes and analysis chunk is 287.73 kB (122.42 kB gzip). This improves domain parsing at a cost of about 118 kB of additional compressed suffix data on scanner pages. Redacted report reconstruction is separate so viewing history does not require the full scanner. These are bundle sizes. No load test or real-user performance assessment was conducted.

## D. GitHub readiness

The root lockfile and installed dependencies were checked. npm audit reported zero known vulnerabilities. The project scanner reviewed working files, staged objects and reachable Git history without printing credential values. No matches were reported. Environment files, SQLite data, node_modules and dist are ignored. No history rewrite, commit, push or external configuration change was performed.

## E. Vercel readiness

Local tests checked static headers, SPA exclusions, API handler responses and the guest fallback. A Vite production preview exercised deep links and a local report. The generator was checked in both guest and hosted modes, including callback path preservation, invalid backend input and agreement with the checked-in configuration. The Vercel platform itself was not invoked. The build output is dist. APP_ORIGIN is required for hosted live checks. PHISHGUARD_ORIGIN and existing provider keys are optional. Google OAuth needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the persistent Node host. The default authentication rewrite intentionally returns 503 until a trusted backend is configured. SQLite, sessions and OAuth state require the existing persistent service. See the [deployment steps](README.md#vercel-setup) for the exact settings and remaining checks.

## F. Final local validation

| Category | Status | Details |
|---|---|---|
| Google OAuth | PARTIAL | Mock provider and negative claims passed. Live consent and callback untested. |
| Database security | PASS | Temporary SQLite, profile isolation, bound parameters and restart checks. |
| Backend APIs | PASS | Local session, consent, request, origin and rate-limit tests. |
| Frontend security | PASS | Literal profile rendering, privacy controls, CSP and redaction checks. |
| Phishing scanner | PASS | Local URL, email, SMS, QR, network fixtures and blocked destinations. |
| Simulation security | PASS | Separate participant scope, scripted data and reset verified. |
| Mobile responsiveness | PASS | Narrow layouts and touch flows in Chrome. |
| Tablet responsiveness | PASS | Width, touch, landscape and navigation checks. |
| Desktop responsiveness | PASS | Layout checks through 1920 pixels. |
| Accessibility | PARTIAL | Automated checks and selected keyboard tests passed. No manual assistive technology review. |
| Performance | PARTIAL | Smaller initial bundle verified. No device or hosted speed benchmark. |
| GitHub readiness | PASS | Local ignore, documentation, dependency and secret checks passed. |
| Vercel readiness | PARTIAL | Local configuration and function tests passed. External host and deployed routing unverified. |
| Production build | PASS | Vite build, artifact scan and local preview passed. |
| Automated tests | PASS | 38 Node tests, lint, browser, language, report and layout checks passed. |

Reproduce with the commands in [README.md](README.md#verification) and [Interface checks](README.md#interface-checks). The local results apply to this workspace and test environment.
