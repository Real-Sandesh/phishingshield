# PhishingShield

PhishingShield checks links, emails, SMS messages, and QR codes for signs of phishing. It explains the warning signs, suggests what to do next, and lets you practice recognizing similar scams in English or Nepali.

**Local scans run in your browser.** You can try the scanner, Academy, and simulations without an account or API keys.

[Quick start](#quick-start) · [Privacy](#privacy-and-history) · [Configuration](#configuration) · [Testing](#verification) · [Deployment](#deployment) · [Security](SECURITY.md)

## Quick start

Install **Node.js 24.x** and **npm**. From the repository root, run

```sh
npm ci
npm run dev
```

Open [localhost:5174](http://localhost:5174/). The development command starts the Vite frontend and the Node API together. Vite forwards requests under `/api` to `127.0.0.1:8791`. Stop both with **Ctrl+C**.

On Windows, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

### Try your first scan

1. Open **Try an example** and select **Mock sign-in**.
2. Choose **Scan URL**. Leave live checks off.
3. Expand **URL Heuristics** and **Compare domains**. Enter `paypal.com` to compare it with the sample hostname.

The sample starts with `paypal.com`, but the host ends in `account-review.test`. The familiar name is a subdomain. The report also flags the unencrypted connection. Try the **PayPal** example next and compare the two reports.

<p align="center">
  <img src="docs/scan-report.png" width="640" alt="PhishingShield scores the fictional sign-in link 95 out of 100 and flags a misleading subdomain, possible impersonation, and unencrypted HTTP.">
</p>

## Explore the app

| Tool | What you can do |
| --- | --- |
| **Scanner** | Analyze a URL, email, or SMS. Decode a QR image locally and review its destination before scanning. Check a list of URLs in Batch. |
| **Reports** | Inspect individual findings, compare hostnames, and review redirects. Copy a summary or download redacted JSON. |
| **Academy** | Work through eight lessons, three quizzes, and five scenarios. Follow a report directly to a related lesson. |
| **Simulation Lab** | Compare a message with an official address in **Spot the signs**, or run a fictional sign-in exercise across two browser tabs. |
| **Dashboard and History** | Review saved scans, track progress, and find the next activity. Search or delete individual records. |
| **Settings** | Switch between English and Nepali, choose a theme, enable private scans, or manage saved data. |

Press **Ctrl+K** or **⌘K** to open commands. Press **/** to focus the scanner.

### How to read a score

| Score | Result | Suggested next step |
| --- | --- | --- |
| 0–29 | Low risk | Confirm the sender and destination before sharing sensitive information. |
| 30–59 | Suspicious | Review the findings and verify the request through a separate channel. |
| 60–100 | High risk | Avoid the link. Open the official app or use a trusted bookmark. |

The scanner adds points for distinct warning signs and caps the result at 100. A score of 95 does **not** mean a 95% probability of phishing. A low score can miss threats. Live-check confidence describes how much evidence was available.

### Practice safely

The **Two VMs** exercise uses browser panels that share the same origin. They do not provide operating-system isolation. Choose **Use demo account** or enter only fictional details. The participant tab sends scripted actions to the other panel. Practice field values stay in the participant tab.

Official addresses appear as text. Fictional phishing destinations use reserved `.test` hosts. The round resets when you leave or start over, and the session score clears on reload.

## Privacy and history

| Mode | What happens to your data |
| --- | --- |
| **Local scan** | The browser analyzes the input without contacting the destination. QR images, messages, and batches stay on the device. |
| **Live URL check** | Choosing **Include live checks** sends a public URL to the backend. The destination and redirects can see the request. DNS, domain registration, and configured reputation services may receive eligible addresses or hostnames. |
| **Guest** | Scan history and Academy attempts are not saved. Theme, language, and private scan preferences apply to the browser. |
| **Signed in** | This browser keeps Academy records and the six most recent eligible local scans for the account. Scan records contain finding IDs, timestamps, and input types. Original submissions, batches, and live reports are excluded. |
| **Private scans** | Live checks and new scan records are disabled. Signed-in Academy progress still saves. |

**Keep confidential URLs, reset links, and access tokens out of live checks.** Live inspections can follow redirects. The server briefly caches eligible root-only reports for up to 60 seconds.

Signing out hides saved activity until the same account returns. History does not sync across devices. Anyone with access to the browser’s storage can inspect local records. On a shared computer, use a separate browser profile or clear your data in **Settings** before signing out.

## Configuration

Only one local configuration file is used. Create `.env` in the repository root if you need custom settings. Add only missing entries to an existing file and restart the server after changes.

```dotenv
APP_ORIGIN=http://localhost:5174
PHISHGUARD_ORIGIN=http://localhost:5174
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_SAFE_BROWSING_API_KEY=
URLHAUS_AUTH_KEY=
VIRUSTOTAL_API_KEY=
# Legacy VirusTotal alias. Leave blank when using VIRUSTOTAL_API_KEY.
VT_API_KEY=
```

- **Origins** — `APP_ORIGIN` is the exact frontend origin without a trailing slash. Omit `PHISHGUARD_ORIGIN` to use that origin, or specify a comma-separated list of frontend origins for live checks.
- **Google sign-in** — Set both Google client credentials on the backend. Local username and password accounts work without them.
- **Optional reputation services** — [Google Safe Browsing](https://developers.google.com/safe-browsing/reference/rest/v5/urls/search), [URLhaus](https://urlhaus.abuse.ch/api/), and [VirusTotal](https://docs.virustotal.com/reference/url-info) use separate keys. Review each provider’s terms before enabling it. DNS, RDAP, TLS, and static page inspection work without these keys.

Git ignores `.env` files and `server/data/`. Keep credentials out of browser code and variables prefixed with `VITE_`.

<details>
<summary><strong>Google OAuth and account storage</strong></summary>

1. Configure a web application client in [Google Cloud](https://console.cloud.google.com/auth/clients).
2. Use `http://localhost:5174` as the local origin. Register `http://localhost:5174/api/auth/google/callback` as the redirect URI.
3. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in the private root `.env`. Restart the server and open [Sign in](http://localhost:5174/login).
4. For production, use the public HTTPS frontend origin and register its exact `/api/auth/google/callback` URL.

The Node API exchanges the authorization code using PKCE and verifies the ID token. Google identities and local accounts remain separate. Local registration requires a 15–128 character passphrase. Local password recovery is unavailable.

SQLite stores profiles and salted scrypt password verifiers in `server/data/accounts.sqlite`. The database persists across restarts. Sessions expire after eight hours or when the API restarts. Only run `npm run accounts` in a private terminal because it displays user profiles.

</details>

## Development

The frontend uses React, React Router, and Vite. The backend uses Node’s HTTP server, SQLite, and the Google authentication library.

| Location | Responsibility |
| --- | --- |
| [src/App.jsx](src/App.jsx) | Routing, navigation, preferences, and account-scoped state |
| [src/components/detection](src/components/detection) | Scanner, domain analysis, QR input, scoring, and reports |
| [src/academy](src/academy) · [src/simulation](src/simulation) | Lessons, quizzes, progress, and interactive training |
| [server](server) | Authentication, SQLite, live inspection, and API tests |
| [api](api) · [vercel.json](vercel.json) | Vercel functions, security headers, and routing |
| [public](public) | Static assets, QR worker, and [jsQR license](public/vendor/jsQR-LICENSE.txt) |

### Live inspection API

`POST /api/check-url` accepts JSON with a public HTTP or HTTPS URL and explicit consent.

```json
{
  "url": "https://www.nrb.org.np/",
  "consent": true
}
```

See [server/types.d.ts](server/types.d.ts) for the response contract. The server validates DNS answers, connects to a validated address, and rechecks each redirect. It inspects up to 256 KiB of static HTML without executing page scripts or submitting forms.

The handler allows up to eight redirects, six simultaneous inspections per process, and 12 requests per minute per socket address. Outbound requests have a five-second timeout and share a 14-second inspection deadline. A reverse proxy can cause multiple clients to share a limit.

## Verification

Run these checks from the repository root.

```sh
npm run verify
npm run test:production
npm audit
```

`verify` runs lint, Node tests, the production build, and checks for exposed secrets in the build and Git. The production preview uses a temporary local API and an in-memory account database. It tests offline recovery, registration, saved activity, and cross-tab logout.

### Interface checks

With Chrome installed and `npm run dev` running, open a second terminal.

| Command | Coverage |
| --- | --- |
| `npm run test:browser` | Accounts, QR decoding, scanning, Academy, touch controls, and simulation |
| `npm run test:layouts` | Routes and Academy activities at widths from 320 to 1920 pixels |
| `npm run test:report` | Report layout, accessibility, and local-only example scans |
| `node check-language.cjs` | English and Nepali language switching and persistence |

To include axe accessibility checks in the layout suite, set `AXE=true` before running it. In PowerShell, use `$env:AXE='true'`.

## Deployment

Run `npm run build` to produce `dist/`. Use `npm run preview` to inspect it locally. For separate development processes, use `npm run dev:local` for Vite and `npm run api` for the Node service.

### Vercel setup

The default Vercel function uses Supabase Auth. Without its environment variables the website stays in guest mode. Local development continues to use SQLite. Local accounts and saved browser activity do not transfer to Supabase.

1. Create a [Supabase project](https://supabase.com/dashboard). Enable email sign-in and email confirmation. In Authentication → URL Configuration, set Site URL to `https://getphishingshield.vercel.app` and allow the exact redirect `https://getphishingshield.vercel.app/api/auth/google/callback`. Both email confirmation and Google use this route. Open email links in the same browser that started registration.
2. For public email registration configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). The default email service only sends to project team members.
3. For [Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google), add the callback displayed by Supabase (`https://<project-ref>.supabase.co/auth/v1/callback`) to the Google web client's authorized redirect URIs. Enter the Google client ID and secret in the Supabase Google provider settings and enable it.
4. In Vercel → Project → Settings → Environment Variables, add these values for Production. Do not use a trailing slash on either origin.

| Variable | Value |
| --- | --- |
| APP_ORIGIN | https://getphishingshield.vercel.app |
| SUPABASE_URL | Project URL from Supabase Connect |
| SUPABASE_PUBLISHABLE_KEY | Publishable key from Supabase API Keys, starting with `sb_publishable_` |
| SUPABASE_GOOGLE_ENABLED | `true` only after step 3 |

5. Deploy the updated repository with Node 24.x and Vite. Redeploy after changing environment variables. Check `/api/auth/session` in a private window for HTTP 200 with `emailAuth: true` and a null user. Then test registration, confirmation, login, profile editing, refresh, logout and Google on `/login`. A guest response alone does not verify the credentials.

Keep keys out of Git, screenshots and chat. Never use a service role key or database password here. Do not prefix these settings with `VITE_`. Run `npm run verify` before pushing. The server stores session tokens in secure HTTP-only cookies. Supabase controls session lifetimes. Profiles use Auth metadata and require no public database tables.

### Alternative deployment with a persistent SQLite API

1. Select the repository root, Vite, and Node 24.x. Use `npm ci`, `npm run build`, and output directory `dist`.
2. To enable the live inspection function, set `APP_ORIGIN` to the exact public HTTPS frontend origin. Configure only the reputation keys you use.
3. For accounts, run `npm run api` on a persistent host with `NODE_ENV=production`, the frontend `APP_ORIGIN`, and any Google credentials. Mount a private, backed-up volume at `server/data/`. Put an HTTPS reverse proxy in front of the loopback listener.
4. Replace the sample origin below with your trusted API origin. Review the generated `vercel.json` before publishing.

```sh
npm run vercel:config -- https://api.example.org
```

Run `npm run vercel:config` without arguments to restore Supabase routing. The generator reads [public/_headers](public/_headers). For SQLite, keep the frontend callback URL registered with Google and forward the original Origin header and cookies through the proxy.

Before public use, restrict outbound network access, block private services and metadata endpoints, disable callback query and request-body logging, and enforce shared quotas at the gateway. Use one account service process until session state is shared. Verify deep links, API routes, session cookies, and OAuth callbacks on the target host.

## Security

Read [SECURITY.md](SECURITY.md) for private reporting instructions and the [security audit report](SECURITY_AUDIT_REPORT.md) for test results, known limitations, and deployment checks. Use the simulation only with fictional data in an authorized training environment.
