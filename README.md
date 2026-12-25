# PhishingShield

React and Vite provide a local phishing scanner. The optional Node API adds public URL inspection. Use Node 24 and npm. No provider keys are required for the local engine, DNS, RDAP, TLS or static HTML checks.

Live checks use the free Cloudflare malware-filtering DNS over HTTPS endpoint without a key. Only eligible hostnames go to that resolver. A blocking address is a warning, and DNS failures are neutral. Only root URLs without query strings are cached.

## Scanner tools

- Use Ctrl+K or Cmd+K to open commands and / to focus the scanner.
- QR images stay in a local worker using jsQR 1.4.0 (license in public/vendor/jsQR-LICENSE.txt). Review the decoded HTTP(S) address before scanning. Live checks are opt-in.
- Compare domains checks hostname boundaries against a domain you enter. It cannot establish ownership.
- Copy a report or download JSON without the original submission. Private mode skips history. Theme preferences persist locally.
- Existing browser storage keys and the PHISHGUARD_ORIGIN setting remain compatible with earlier versions.

## Local setup

From the repository root, run these commands in PowerShell.

```powershell
npm.cmd ci
npm.cmd ci --prefix server
npm.cmd --prefix server start
```

In a second terminal run `npm.cmd run dev -- --port 5174`. Open http://localhost:5174. The server binds to 127.0.0.1:8791. Vite development and preview proxy /api/check-url. To use local checks only, start Vite without the service. The frontend build remains `npm.cmd run build` and deploys from dist.

For optional feeds copy .env.example to .env in the repository root and edit it locally. Restart the API after changes. Never prefix keys with VITE_. Use an exact PHISHGUARD_ORIGIN list for your frontend. Configure only services whose licensing and privacy terms apply to your deployment.

- [Google Safe Browsing v5](https://developers.google.com/safe-browsing/reference/rest/v5/urls/search) uses GOOGLE_SAFE_BROWSING_API_KEY for URL lookups. Check Google’s non-commercial usage and warning requirements before release.
- [URLhaus](https://urlhaus.abuse.ch/api/) requires URLHAUS_AUTH_KEY.
- [VirusTotal](https://docs.virustotal.com/reference/url-info) reads existing reports using VIRUSTOTAL_API_KEY or the legacy VT_API_KEY. The server limits these attempts to four per minute per process. No scans are submitted.

## What is sent

Local checks, messages, and batches never contact the inspected destination. Private mode skips local history and disables live inspection. Saved history contains up to six sets of finding IDs, timestamps and input types. Pasted content is excluded.

Selecting **Include live checks** and scanning sends a public web address to the server. The site and redirects can record the server request. Do not send confidential URLs, access tokens or links that trigger actions. Eligible original and final URLs may be sent to configured intelligence providers. Query-bearing addresses, IP hosts and restricted names are excluded from feed lookups. DNS and domain registration requests can disclose hostnames. The in-memory report cache holds up to 100 successful reports for 60 seconds and skips query-bearing chains. Live reports never enter browser history.

## API

POST /api/check-url with Content-Type application/json and body `{"url":"https://example.org/","consent":true}`. See server/types.d.ts for the response contract. Unavailable evidence returns info checks. An incomplete chain has a null finalUrl. Confidence indicates coverage, not a probability. Weights are heuristic, not statistically calibrated. Maximum score 100. Low 0–29, medium 30–59, high 60–100. Positive list results enforce a minimum of 85. One VirusTotal flag alone is treated as uncertain.

The server restricts schemes and ports, rejects credentials and special-use destinations, validates A and AAAA answers, connects to the validated IP with the original TLS identity, and repeats checks on each redirect. It follows at most eight HTTP redirects. No scripts, frames, refresh directives, form submissions or subresources are executed. Only static HTML up to 256 KiB is inspected. Limits include 5 seconds per outbound request, a 14-second shared abort signal, 12 requests per minute per socket address and six active scans per process. Domain registration may describe the hosting service. Missing mail records carry no score penalty.

## Deployment

Serve the existing dist folder with HTTPS and SPA fallback. To enable live checks, run the API on a dedicated isolated host and reverse proxy only POST /api/check-url on the same origin before the SPA fallback. Keep keys and .env outside the static root. Apply public/_headers at the web server. Restrict egress to approved DNS and public HTTP(S), deny internal networks and metadata at the firewall, run without cloud credentials, disable URL and body logging, and add authentication, abuse controls, provider budgets and shared per-user quotas at the gateway. The built-in counters are process-local and intentionally ignore forwarded IP headers. A reverse proxy may collapse all clients into one quota. Do not expose Vite as a production server.

## Verification

```powershell
npm.cmd run build
npm.cmd run lint
node --test server/*.test.js src/components/detection/tests/*.test.js
```

Set QR_TEST=true with qrcode on NODE_PATH to generate a local fixture. Set REQUIRE_API=true to verify server rejection of loopback URLs. Browser checks require Chrome and playwright-core on NODE_PATH. Set DETECTION_URL to the local site, set AXE=true with axe-core available for accessibility checks, then run `node src/components/detection/tests/browser.cjs`. Tests use fixtures for the reputation providers, HTML, DNS blocking and redirect cases. Live API keys are not needed.